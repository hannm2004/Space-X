-- Đơn hàng và thanh toán (D40). Tiền là số nguyên đồng; thời điểm do ứng dụng ghi theo giờ UTC.

CREATE TABLE orders (
    id         BIGINT                                                  NOT NULL AUTO_INCREMENT,
    -- Mã đơn người mua ghi vào nội dung chuyển khoản.
    code       VARCHAR(20)                                             NOT NULL,
    user_id    BIGINT                                                  NOT NULL,
    course_id  BIGINT                                                  NOT NULL,
    -- Giá chốt lúc tạo đơn; đổi học phí sau đó không đổi đơn cũ.
    amount_vnd BIGINT                                                  NOT NULL,
    status     ENUM ('PENDING_PAYMENT', 'PAID', 'EXPIRED', 'REFUNDED') NOT NULL DEFAULT 'PENDING_PAYMENT',
    expires_at DATETIME(6)                                             NOT NULL,
    paid_at    DATETIME(6)                                             NULL,
    created_at DATETIME(6)                                             NOT NULL,
    updated_at DATETIME(6)                                             NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    -- Chỉ có giá trị khi đơn đang chờ. MySQL không có chỉ mục duy nhất theo điều kiện, nhưng cho nhiều dòng NULL
    -- trong chỉ mục UNIQUE, nên cột này giữ đúng một đơn đang chờ cho mỗi cặp người dùng và khóa.
    pending_course_id BIGINT GENERATED ALWAYS AS (IF(status = 'PENDING_PAYMENT', course_id, NULL)) VIRTUAL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_orders_code (code),
    UNIQUE KEY uk_orders_one_pending (user_id, pending_course_id),
    KEY idx_orders_course (course_id),
    -- Tìm đơn đã quá hạn.
    KEY idx_orders_status_expires (status, expires_at),
    -- Không ghi ON DELETE (mặc định là chặn): đơn là lịch sử tiền, không mất khi xóa người dùng hay khóa.
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_orders_course FOREIGN KEY (course_id) REFERENCES courses (id),
    CONSTRAINT chk_orders_amount CHECK (amount_vnd > 0),
    CONSTRAINT chk_orders_paid_at CHECK (status NOT IN ('PAID', 'REFUNDED') OR paid_at IS NOT NULL)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- Mỗi dòng là một lần tiền về. Một đơn có thể có nhiều dòng (trả hai lần).
CREATE TABLE payments (
    id           BIGINT                  NOT NULL AUTO_INCREMENT,
    order_id     BIGINT                  NOT NULL,
    method       ENUM ('VIETQR', 'VNPAY') NOT NULL,
    amount_vnd   BIGINT                  NOT NULL,
    -- Mã giao dịch của ngân hàng hoặc cổng.
    reference    VARCHAR(100)            NOT NULL,
    -- Admin xác nhận tay.
    confirmed_by BIGINT                  NULL,
    -- Tiền về khi người mua đã có quyền học: phải hoàn lại.
    needs_refund BOOLEAN                 NOT NULL DEFAULT FALSE,
    paid_at      DATETIME(6)             NOT NULL,
    created_at   DATETIME(6)             NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    -- Một giao dịch chỉ ghi một lần, kể cả khi cổng gửi lại thông báo.
    UNIQUE KEY uk_payments_method_reference (method, reference),
    KEY idx_payments_order (order_id),
    CONSTRAINT fk_payments_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_payments_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users (id),
    CONSTRAINT chk_payments_amount CHECK (amount_vnd > 0),
    CONSTRAINT chk_payments_confirmed_by CHECK (method <> 'VIETQR' OR confirmed_by IS NOT NULL)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;

-- Nhật ký các tín hiệu thanh toán (Admin xác nhận; sau này là thông báo IPN của cổng). Chỉ thêm, không sửa.
CREATE TABLE payment_events (
    id         BIGINT                 NOT NULL AUTO_INCREMENT,
    -- NULL khi thông báo của cổng không khớp đơn nào.
    order_id   BIGINT                 NULL,
    source     ENUM ('ADMIN', 'VNPAY') NOT NULL,
    result     VARCHAR(40)            NOT NULL,
    reference  VARCHAR(100)           NULL,
    amount_vnd BIGINT                 NULL,
    actor_id   BIGINT                 NULL,
    created_at DATETIME(6)            NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_payment_events_order (order_id),
    CONSTRAINT fk_payment_events_order FOREIGN KEY (order_id) REFERENCES orders (id),
    CONSTRAINT fk_payment_events_actor FOREIGN KEY (actor_id) REFERENCES users (id),
    CONSTRAINT chk_payment_events_actor CHECK (source <> 'ADMIN' OR actor_id IS NOT NULL)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
