package vn.spacex.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Nhật ký thanh toán, chỉ thêm.
@Entity
@Table(name = "payment_events")
public class PaymentEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_id")
    private Long orderId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentEventSource source;

    @Column(nullable = false)
    private String result;

    private String reference;

    @Column(name = "amount_vnd")
    private Long amountVnd;

    @Column(name = "actor_id")
    private Long actorId;

    protected PaymentEvent() {
    }

    public static PaymentEvent adminConfirmed(long orderId, long amountVnd, String reference, long adminId) {
        PaymentEvent event = new PaymentEvent();
        event.orderId = orderId;
        event.source = PaymentEventSource.ADMIN;
        event.result = "CONFIRMED";
        event.reference = reference;
        event.amountVnd = amountVnd;
        event.actorId = adminId;
        return event;
    }

    public static PaymentEvent adminRefunded(long orderId, long amountVnd, String reference, long adminId) {
        PaymentEvent event = adminConfirmed(orderId, amountVnd, reference, adminId);
        event.result = "REFUNDED";
        return event;
    }

    // Thông báo IPN đã qua kiểm chữ ký. orderId rỗng khi mã đơn không khớp đơn nào.
    public static PaymentEvent vnpay(Long orderId, String result, String reference, long amountVnd) {
        PaymentEvent event = new PaymentEvent();
        event.orderId = orderId;
        event.source = PaymentEventSource.VNPAY;
        event.result = result;
        event.reference = reference;
        event.amountVnd = amountVnd;
        return event;
    }
}
