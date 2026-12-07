package vn.spacex.email;

// Ranh giới tới dịch vụ gửi thư. Test dùng bản giả; chạy thật là Resend (HTTPS), không dùng SMTP vì Render Free chặn cổng SMTP.
// Người gọi quyết định xử lý lỗi: gửi thư lỗi chỉ ghi log, không được hoàn tác việc đã làm (ví dụ thanh toán).
public interface EmailSender {

    void send(EmailMessage message);
}
