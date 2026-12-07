package vn.spacex.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

// Một lần tiền về cho một đơn.
@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id", nullable = false)
    private Long orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod method;

    @Column(name = "amount_vnd", nullable = false)
    private long amountVnd;

    @Column(nullable = false)
    private String reference;

    @Column(name = "confirmed_by")
    private Long confirmedBy;

    @Column(name = "needs_refund", nullable = false)
    private boolean needsRefund;

    @Column(name = "paid_at", nullable = false)
    private LocalDateTime paidAt;

    protected Payment() {
    }

    // Chuyển khoản do Admin xác nhận sau khi thấy tiền trong sao kê.
    public static Payment confirmedTransfer(long orderId, long amountVnd, String reference, long adminId,
                                            boolean needsRefund, LocalDateTime paidAt) {
        Payment payment = new Payment();
        payment.orderId = orderId;
        payment.method = PaymentMethod.VIETQR;
        payment.amountVnd = amountVnd;
        payment.reference = reference;
        payment.confirmedBy = adminId;
        payment.needsRefund = needsRefund;
        payment.paidAt = paidAt;
        return payment;
    }

    // Tiền về qua VNPay (thông báo IPN đã kiểm chữ ký và số tiền). Không có người xác nhận: confirmed_by để trống.
    public static Payment gatewayPaid(long orderId, long amountVnd, String reference, boolean needsRefund,
                                      LocalDateTime paidAt) {
        Payment payment = new Payment();
        payment.orderId = orderId;
        payment.method = PaymentMethod.VNPAY;
        payment.amountVnd = amountVnd;
        payment.reference = reference;
        payment.needsRefund = needsRefund;
        payment.paidAt = paidAt;
        return payment;
    }

    // Đơn gốc của cùng người, cùng khóa vừa được hoàn nên lần trả này thành tiền của quyền học đang giữ (L1).
    public void noLongerNeedsRefund() {
        needsRefund = false;
    }
}
