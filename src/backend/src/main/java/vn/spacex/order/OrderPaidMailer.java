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
import vn.spacex.user.UserRepository;

import java.util.List;

// Gửi thư xác nhận sau khi giao dịch đổi đơn sang PAID đã commit: gọi mạng không giữ khóa dòng trong database, và thư lỗi
// không thể hoàn tác thanh toán (chỉ ghi log, không ghi địa chỉ email).
@Component
public class OrderPaidMailer {

    private static final Logger log = LoggerFactory.getLogger(OrderPaidMailer.class);

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final EmailSender emailSender;
    private final String baseUrl;

    public OrderPaidMailer(UserRepository userRepository, CourseRepository courseRepository, EmailSender emailSender,
                           @Value("${app.base-url}") String baseUrl) {
        this.userRepository = userRepository;
        this.courseRepository = courseRepository;
        this.emailSender = emailSender;
        this.baseUrl = baseUrl;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderPaid(OrderPaidEvent event) {
        var user = userRepository.findById(event.userId());
        var course = courseRepository.findById(event.courseId());
        if (user.isEmpty() || course.isEmpty()) {
            log.warn("Không gửi thư xác nhận đơn {}: không còn người mua hoặc khóa", event.orderCode());
            return;
        }
        String title = course.get().getTitle();
        String text = """
                Chào %s,

                Trung tâm Tin học SPACE-X đã nhận thanh toán cho đơn %s. Bạn đã được ghi danh khóa "%s" và có thể học ngay \
                ở mục "Khóa học của tôi".

                Đây là môi trường thử nghiệm của một đồ án sinh viên, không thu tiền thật.
                """.formatted(user.get().getDisplayName(), event.orderCode(), title);
        String html = EmailTemplate.render("Bạn đã được ghi danh",
                "Chào " + user.get().getDisplayName() + ", trung tâm đã nhận thanh toán của bạn. Bạn có thể học ngay ở mục "
                        + "\"Khóa học của tôi\".",
                null,
                List.of(new EmailTemplate.Row("Khóa học", title), new EmailTemplate.Row("Mã đơn", event.orderCode())),
                EmailTemplate.button("Vào học ngay", baseUrl, "/khoa-hoc-cua-toi"),
                "Đây là môi trường thử nghiệm của một đồ án sinh viên, không thu tiền thật.");
        try {
            emailSender.send(new EmailMessage(user.get().getEmail(), "Đã ghi danh khóa " + title, text, html));
        } catch (EmailSendException e) {
            log.warn("Không gửi được thư xác nhận đơn {}: {}", event.orderCode(), e.getMessage());
        }
    }
}
