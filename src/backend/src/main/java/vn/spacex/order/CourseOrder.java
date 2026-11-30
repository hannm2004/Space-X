package vn.spacex.order;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Duration;
import java.time.LocalDateTime;

// Đơn mua một khóa. Tên không phải "Order" vì đó là từ khóa của JPQL. Mọi thời điểm là giờ UTC.
@Entity
@Table(name = "orders")
public class CourseOrder {

    private static final Duration LIFETIME = Duration.ofHours(24);

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String code;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "amount_vnd", nullable = false)
    private long amountVnd;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    protected CourseOrder() {
    }

    // amountVnd do server lấy từ học phí của khóa, không bao giờ từ trình duyệt.
    static CourseOrder create(String code, long userId, long courseId, long amountVnd, LocalDateTime now) {
        CourseOrder order = new CourseOrder();
        order.code = code;
        order.userId = userId;
        order.courseId = courseId;
        order.amountVnd = amountVnd;
        order.status = OrderStatus.PENDING_PAYMENT;
        order.createdAt = now;
        order.expiresAt = now.plus(LIFETIME);
        return order;
    }

    // Đơn đã hết hạn vẫn nhận tiền về muộn: học trực tuyến không giới hạn chỗ (D40).
    void markPaid(LocalDateTime now) {
        if (status != OrderStatus.PENDING_PAYMENT && status != OrderStatus.EXPIRED) {
            throw OrderConflictException.notConfirmable();
        }
        status = OrderStatus.PAID;
        paidAt = now;
    }

    // Admin đã chuyển tiền trả lại. paidAt giữ nguyên vì là lịch sử.
    void markRefunded() {
        if (status != OrderStatus.PAID) {
            throw OrderConflictException.notRefundable();
        }
        status = OrderStatus.REFUNDED;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getCourseId() {
        return courseId;
    }

    public long getAmountVnd() {
        return amountVnd;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public LocalDateTime getExpiresAt() {
        return expiresAt;
    }

    public LocalDateTime getPaidAt() {
        return paidAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
