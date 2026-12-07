package vn.spacex.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

// Dùng khi chưa cấu hình Resend (máy dev, CI, hay chưa tạo tài khoản): không gửi gì và chỉ ghi một dòng log, không ghi
// địa chỉ hay nội dung thư.
public class DisabledEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(DisabledEmailSender.class);

    @Override
    public void send(EmailMessage message) {
        log.info("Email đang tắt (chưa đặt RESEND_API_KEY và EMAIL_FROM), bỏ qua một thư");
    }
}
