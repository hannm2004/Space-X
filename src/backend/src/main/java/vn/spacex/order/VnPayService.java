package vn.spacex.order;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.enrollment.EnrollmentStatus;
import vn.spacex.payment.GatewayNotification;
import vn.spacex.payment.GatewayPaymentRequest;
import vn.spacex.payment.Payment;
import vn.spacex.payment.PaymentEvent;
import vn.spacex.payment.PaymentEventRepository;
import vn.spacex.payment.PaymentGateway;
import vn.spacex.payment.PaymentGatewayUnavailableException;
import vn.spacex.payment.PaymentMethod;
import vn.spacex.payment.PaymentRepository;
import vn.spacex.user.UserRepository;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Optional;

// Thanh toán qua cổng trực tuyến (VNPay sandbox). Đơn chỉ thành PAID khi thông báo IPN có chữ ký hợp lệ VÀ đúng số tiền
// của đơn; trang "return" của trình duyệt không đổi gì (người dùng có thể tự gõ địa chỉ đó).
@Service
public class VnPayService {

    private static final Logger log = LoggerFactory.getLogger(VnPayService.class);

    // Mã phản hồi theo tài liệu IPN của VNPay: cổng gửi lại thông báo nếu không nhận được "00".
    public record IpnResult(String rspCode, String message) {
        static final IpnResult OK = new IpnResult("00", "Confirm Success");
        static final IpnResult ORDER_NOT_FOUND = new IpnResult("01", "Order not found");
        static final IpnResult ALREADY_CONFIRMED = new IpnResult("02", "Order already confirmed");
        static final IpnResult INVALID_AMOUNT = new IpnResult("04", "Invalid amount");
        static final IpnResult INVALID_SIGNATURE = new IpnResult("97", "Invalid signature");
    }

    private final CourseOrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentEventRepository paymentEventRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final PaymentGateway gateway;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public VnPayService(CourseOrderRepository orderRepository, PaymentRepository paymentRepository,
                        PaymentEventRepository paymentEventRepository, EnrollmentRepository enrollmentRepository,
                        UserRepository userRepository, PaymentGateway gateway, Clock clock,
                        ApplicationEventPublisher events) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.paymentEventRepository = paymentEventRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.gateway = gateway;
        this.clock = clock;
        this.events = events;
    }

    public boolean enabled() {
        return gateway.enabled();
    }

    // Số tiền lấy từ đơn đã chốt ở server. Đơn của người khác và mã không tồn tại cùng một lỗi.
    @Transactional
    public String createPaymentUrl(long userId, String code, String ipAddress) {
        if (!gateway.enabled()) {
            throw new PaymentGatewayUnavailableException();
        }
        LocalDateTime now = OrderTimes.now(clock);
        orderRepository.expirePending(now);
        CourseOrder order = orderRepository.findViewByUserIdAndCode(userId, code)
                .map(OrderView::order)
                .orElseThrow(OrderNotFoundException::new);
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw OrderConflictException.notPayable();
        }
        return gateway.createPaymentUrl(new GatewayPaymentRequest(
                order.getCode(), order.getAmountVnd(), ipAddress, clock.instant(), "Thanh toan don " + order.getCode()));
    }

    @Transactional
    public IpnResult handleIpn(Map<String, String> params) {
        Optional<GatewayNotification> parsed = gateway.parseNotification(params);
        if (parsed.isEmpty()) {
            // Không ghi tham số vào log: chưa tin được nội dung, và có thể chứa dữ liệu của người khác.
            log.warn("Thông báo VNPay không hợp lệ (sai chữ ký hoặc thiếu trường)");
            return IpnResult.INVALID_SIGNATURE;
        }
        GatewayNotification notice = parsed.get();
        Optional<CourseOrder> found = orderRepository.findForUpdateByCode(notice.orderCode());
        if (found.isEmpty()) {
            paymentEventRepository.save(PaymentEvent.vnpay(null, "ORDER_NOT_FOUND", notice.transactionNo(), notice.amountVnd()));
            return IpnResult.ORDER_NOT_FOUND;
        }
        CourseOrder order = found.get();
        if (notice.amountVnd() != order.getAmountVnd()) {
            paymentEventRepository.save(PaymentEvent.vnpay(
                    order.getId(), "AMOUNT_MISMATCH", notice.transactionNo(), notice.amountVnd()));
            return IpnResult.INVALID_AMOUNT;
        }
        if (!notice.success()) {
            // Người mua hủy hoặc thẻ bị từ chối: đơn vẫn chờ, họ có thể thử lại hoặc chuyển khoản.
            paymentEventRepository.save(PaymentEvent.vnpay(
                    order.getId(), "FAILED", notice.transactionNo(), notice.amountVnd()));
            return IpnResult.OK;
        }
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT && order.getStatus() != OrderStatus.EXPIRED
                || paymentRepository.existsByMethodAndReference(PaymentMethod.VNPAY, notice.transactionNo())) {
            // Thông báo lặp, hoặc đơn đã PAID/REFUNDED: chỉ tính một lần.
            return IpnResult.ALREADY_CONFIRMED;
        }
        // Khóa thêm dòng người mua, giống AdminOrderService.confirm: hai đơn cùng người xử lý cùng lúc phải xếp hàng.
        userRepository.findForUpdate(order.getUserId());
        LocalDateTime now = OrderTimes.now(clock);
        order.markPaid(now);
        boolean alreadyEnrolled = enrollmentRepository.existsByUserIdAndCourseIdAndStatus(
                order.getUserId(), order.getCourseId(), EnrollmentStatus.ACTIVE);
        paymentRepository.saveAndFlush(Payment.gatewayPaid(
                order.getId(), order.getAmountVnd(), notice.transactionNo(), alreadyEnrolled, now));
        enrollmentRepository.grantFromOrder(order.getUserId(), order.getCourseId());
        paymentEventRepository.save(PaymentEvent.vnpay(
                order.getId(), "PAID", notice.transactionNo(), notice.amountVnd()));
        events.publishEvent(new OrderPaidEvent(order.getCode(), order.getUserId(), order.getCourseId()));
        return IpnResult.OK;
    }
}
