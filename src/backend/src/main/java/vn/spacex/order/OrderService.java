package vn.spacex.order;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.course.Course;
import vn.spacex.course.CourseAccessType;
import vn.spacex.course.CourseNotFoundException;
import vn.spacex.course.CourseRepository;
import vn.spacex.course.CourseStatus;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.enrollment.EnrollmentStatus;
import vn.spacex.payment.VietQrTransfer;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

// Đơn hàng phía người mua. userId do controller lấy từ session, không bao giờ từ dữ liệu trình duyệt gửi lên.
@Service
public class OrderService {

    private static final int MAX_INSERT_ATTEMPTS = 3;

    private final CourseOrderRepository orderRepository;
    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final OrderCodeGenerator codeGenerator;
    private final VietQrTransfer vietQrTransfer;
    private final Clock clock;

    public OrderService(CourseOrderRepository orderRepository, CourseRepository courseRepository,
                        EnrollmentRepository enrollmentRepository, OrderCodeGenerator codeGenerator,
                        VietQrTransfer vietQrTransfer, Clock clock) {
        this.orderRepository = orderRepository;
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.codeGenerator = codeGenerator;
        this.vietQrTransfer = vietQrTransfer;
        this.clock = clock;
    }

    // created = false nghĩa là trả lại đơn đang chờ đã có.
    public record Placed(OrderResponse order, boolean created) {
    }

    // Cố ý không đặt @Transactional: mỗi lời gọi repository chạy trong transaction riêng. Khi hai yêu cầu cùng chèn,
    // chỉ mục uk_orders_one_pending chặn một bên; ngoại lệ bắt được ở đây và đọc lại được đơn của bên kia (trong một
    // transaction chung thì không đọc hay thử lại được nữa).
    public Placed place(long userId, long courseId) {
        // Khóa nháp, đã lưu trữ và không tồn tại cùng một lỗi.
        Course course = courseRepository.findById(courseId)
                .filter(found -> found.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(CourseNotFoundException::new);
        if (course.getAccessType() == CourseAccessType.FREE) {
            throw OrderConflictException.freeCourse();
        }
        if (enrollmentRepository.existsByUserIdAndCourseIdAndStatus(userId, courseId, EnrollmentStatus.ACTIVE)) {
            throw OrderConflictException.alreadyEnrolled();
        }
        if (course.getTuitionVnd() <= 0) {
            throw OrderConflictException.notForSale();
        }
        LocalDateTime now = OrderTimes.now(clock);
        orderRepository.expirePending(now);
        Optional<CourseOrder> pending = findPending(userId, courseId);
        if (pending.isPresent()) {
            return new Placed(respond(pending.get(), course), false);
        }
        for (int attempt = 1; ; attempt++) {
            try {
                CourseOrder order = orderRepository.saveAndFlush(CourseOrder.create(
                        codeGenerator.next(), userId, courseId, course.getTuitionVnd(), now));
                return new Placed(respond(order, course), true);
            } catch (DataIntegrityViolationException e) {
                Optional<CourseOrder> racing = findPending(userId, courseId);
                if (racing.isPresent()) {
                    return new Placed(respond(racing.get(), course), false);
                }
                // Không có đơn của bên kia thì là trùng mã đơn: sinh mã khác. Lỗi lặp lại thì không phải do mã.
                if (attempt >= MAX_INSERT_ATTEMPTS) {
                    throw e;
                }
            }
        }
    }

    @Transactional
    public List<OrderResponse> listMine(long userId) {
        orderRepository.expirePending(OrderTimes.now(clock));
        return orderRepository.findViewsByUserId(userId).stream().map(this::respond).toList();
    }

    // Đơn của người khác và mã không tồn tại cùng một lỗi.
    @Transactional
    public OrderResponse getMine(long userId, String code) {
        orderRepository.expirePending(OrderTimes.now(clock));
        return orderRepository.findViewByUserIdAndCode(userId, code)
                .map(this::respond)
                .orElseThrow(OrderNotFoundException::new);
    }

    private Optional<CourseOrder> findPending(long userId, long courseId) {
        return orderRepository.findByUserIdAndCourseIdAndStatus(userId, courseId, OrderStatus.PENDING_PAYMENT);
    }

    private OrderResponse respond(OrderView view) {
        return respond(view.order(), view.courseSlug(), view.courseTitle());
    }

    private OrderResponse respond(CourseOrder order, Course course) {
        return respond(order, course.getSlug(), course.getTitle());
    }

    private OrderResponse respond(CourseOrder order, String courseSlug, String courseTitle) {
        return OrderResponse.of(order, courseSlug, courseTitle,
                order.getStatus() == OrderStatus.PENDING_PAYMENT
                        ? vietQrTransfer.instructionsFor(order.getCode(), order.getAmountVnd())
                        : null);
    }
}
