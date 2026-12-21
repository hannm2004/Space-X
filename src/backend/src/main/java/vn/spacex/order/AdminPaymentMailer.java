package vn.spacex.order;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import vn.spacex.course.CourseRepository;
import vn.spacex.email.EmailMessage;
import vn.spacex.email.EmailSendException;
import vn.spacex.email.EmailSender;
import vn.spacex.email.EmailTemplate;

import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

// Báo cho quản trị khi một đơn đã thanh toán. Tách khỏi OrderPaidMailer để thư này vẫn đi khi thư cho người mua lỗi (Resend
// chưa có tên miền chỉ gửi được tới chủ tài khoản). Thư không mang tên hay địa chỉ của người mua. Địa chỉ nhận trống thì tắt.
@Component
public class AdminPaymentMailer {

    private static final Logger log = LoggerFactory.getLogger(AdminPaymentMailer.class);
    private static final DateTimeFormatter PAID_AT = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");
    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");

    private final CourseOrderRepository orderRepository;
    private final CourseRepository courseRepository;
    private final EmailSender emailSender;
    private final String recipient;
    private final String baseUrl;

    public AdminPaymentMailer(CourseOrderRepository orderRepository, CourseRepository courseRepository,
                              EmailSender emailSender, @Value("${app.email.admin-notify}") String recipient,
                              @Value("${app.base-url}") String baseUrl) {
        this.orderRepository = orderRepository;
        this.courseRepository = courseRepository;
        this.emailSender = emailSender;
        this.recipient = recipient.strip();
        this.baseUrl = baseUrl;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPaid(OrderPaidEvent event) {
        if (recipient.isEmpty()) {
            return;
        }
        var order = orderRepository.findByCode(event.orderCode());
        var course = courseRepository.findById(event.courseId());
        if (order.isEmpty() || course.isEmpty()) {
            log.warn("Không gửi thư báo quản trị cho đơn {}: không còn đơn hoặc khóa", event.orderCode());
            return;
        }
        String amount = NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN"))
                .format(order.get().getAmountVnd()) + " đ";
        String text = """
                Đơn %s vừa được thanh toán.

                Khóa: %s
                Số tiền: %s

                Xem chi tiết ở mục đơn hàng trong trang quản trị.
                """.formatted(event.orderCode(), course.get().getTitle(), amount);

        List<EmailTemplate.Row> rows = new ArrayList<>();
        rows.add(new EmailTemplate.Row("Mã đơn", event.orderCode()));
        rows.add(new EmailTemplate.Row("Khóa học", course.get().getTitle()));
        if (order.get().getPaidAt() != null) {
            rows.add(new EmailTemplate.Row("Thanh toán lúc", PAID_AT.format(
                    order.get().getPaidAt().atOffset(ZoneOffset.UTC).atZoneSameInstant(VIETNAM))));
        }
        String html = EmailTemplate.render("Đơn hàng đã được thanh toán", "Một đơn mua khóa học vừa được thanh toán.",
                amount, rows, EmailTemplate.button("Xem đơn hàng", baseUrl, "/quan-tri/don-hang"),
                "Thư tự động gửi cho quản trị viên của Trung tâm Tin học SPACE-X.");
        try {
            emailSender.send(new EmailMessage(recipient, "Đơn " + event.orderCode() + " đã thanh toán", text, html));
        } catch (EmailSendException e) {
            log.warn("Không gửi được thư báo quản trị cho đơn {}: {}", event.orderCode(), e.getMessage());
        }
    }
}
