package vn.spacex.order;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.common.api.LikePatterns;
import vn.spacex.common.api.PageResponse;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.enrollment.EnrollmentStatus;
import vn.spacex.payment.Payment;
import vn.spacex.payment.PaymentEvent;
import vn.spacex.payment.PaymentEventRepository;
import vn.spacex.payment.PaymentMethod;
import vn.spacex.payment.PaymentRepository;
import vn.spacex.user.UserRepository;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Set;

// adminId do controller lấy từ session. Chỉ ADMIN tới được đây (luật "/api/admin/**" trong SecurityConfig).
@Service
public class AdminOrderService {

    private final CourseOrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentEventRepository paymentEventRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final UserRepository userRepository;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public AdminOrderService(CourseOrderRepository orderRepository, PaymentRepository paymentRepository,
                             PaymentEventRepository paymentEventRepository,
                             EnrollmentRepository enrollmentRepository, UserRepository userRepository, Clock clock,
                             ApplicationEventPublisher events) {
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.paymentEventRepository = paymentEventRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.userRepository = userRepository;
        this.clock = clock;
        this.events = events;
    }

    @Transactional
    public PageResponse<AdminOrderResponse> list(OrderStatus status, String q, boolean needsRefund,
                                                 int page, int size) {
        orderRepository.expirePending(OrderTimes.now(clock));
        Page<AdminOrderRow> rows = orderRepository.search(
                status, LikePatterns.contains(q), needsRefund, PageRequest.of(page, size));
        Set<Long> refunds = rows.isEmpty() ? Set.of() : paymentRepository.findOrderIdsNeedingRefund(
                rows.getContent().stream().map(row -> row.order().getId()).toList());
        return PageResponse.of(rows,
                row -> AdminOrderResponse.of(row, refunds.contains(row.order().getId())));
    }

    // Ghi tiền, đổi trạng thái đơn và cấp quyền trong cùng một transaction: lỗi ở bước nào thì không bước nào còn lại.
    @Transactional
    public AdminOrderResponse confirm(long adminId, long orderId, String reference) {
        CourseOrder order = orderRepository.findForUpdate(orderId).orElseThrow(OrderNotFoundException::new);
        // Khóa thêm dòng người mua: hai đơn của cùng một người xác nhận cùng lúc phải xếp hàng, nếu không cả hai đều
        // thấy "chưa có quyền" và lần trả thừa không vào danh sách cần hoàn.
        userRepository.findForUpdate(order.getUserId());
        LocalDateTime now = OrderTimes.now(clock);
        order.markPaid(now);

        String normalized = reference.trim();
        if (paymentRepository.existsByMethodAndReference(PaymentMethod.VIETQR, normalized)) {
            throw OrderConflictException.duplicateReference();
        }
        boolean alreadyEnrolled = enrollmentRepository.existsByUserIdAndCourseIdAndStatus(
                order.getUserId(), order.getCourseId(), EnrollmentStatus.ACTIVE);
        try {
            paymentRepository.saveAndFlush(Payment.confirmedTransfer(
                    order.getId(), order.getAmountVnd(), normalized, adminId, alreadyEnrolled, now));
        } catch (DataIntegrityViolationException e) {
            // Mã vừa được ghi cho đơn khác giữa lúc kiểm tra và lúc chèn; chỉ mục UNIQUE là chốt cuối.
            throw OrderConflictException.duplicateReference();
        }
        enrollmentRepository.grantFromOrder(order.getUserId(), order.getCourseId());
        paymentEventRepository.save(
                PaymentEvent.adminConfirmed(order.getId(), order.getAmountVnd(), normalized, adminId));
        // Thư xác nhận gửi sau khi transaction commit (OrderPaidMailer), nên lỗi gửi thư không làm hỏng xác nhận.
        events.publishEvent(new OrderPaidEvent(order.getCode(), order.getUserId(), order.getCourseId()));

        AdminOrderRow row = orderRepository.findAdminRow(order.getId()).orElseThrow(OrderNotFoundException::new);
        return AdminOrderResponse.of(row, alreadyEnrolled);
    }

    // Hoàn tiền do Admin chuyển tay, không gọi API của cổng. Quyền học mua bằng đơn chỉ bị thu hồi khi người mua
    // không còn đơn đã trả nào khác của khóa đó; tiến độ học giữ nguyên.
    // Mỗi đơn hoàn được một lần (markRefunded dưới khóa dòng). Khi vẫn còn đơn đã trả khác mà đơn vừa hoàn không phải
    // khoản thừa, một khoản thừa trở thành tiền của quyền học đang giữ: bỏ cờ "cần hoàn" của đúng một khoản đó, nếu
    // không Admin sẽ hoàn thêm lần nữa (L1).
    @Transactional
    public AdminOrderResponse refund(long adminId, long orderId, String reference) {
        CourseOrder order = orderRepository.findForUpdate(orderId).orElseThrow(OrderNotFoundException::new);
        userRepository.findForUpdate(order.getUserId());
        order.markRefunded();
        if (!orderRepository.existsByUserIdAndCourseIdAndStatus(
                order.getUserId(), order.getCourseId(), OrderStatus.PAID)) {
            enrollmentRepository.revokeOrderGrant(order.getUserId(), order.getCourseId());
        } else if (!paymentRepository.existsByOrderIdAndNeedsRefundTrue(order.getId())) {
            orderRepository.findExtraPayments(order.getUserId(), order.getCourseId()).stream()
                    .findFirst()
                    .ifPresent(Payment::noLongerNeedsRefund);
        }
        paymentEventRepository.save(
                PaymentEvent.adminRefunded(order.getId(), order.getAmountVnd(), reference.trim(), adminId));

        AdminOrderRow row = orderRepository.findAdminRow(order.getId()).orElseThrow(OrderNotFoundException::new);
        return AdminOrderResponse.of(row, false);
    }
}
