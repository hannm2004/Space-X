package vn.spacex.email;

import org.junit.jupiter.api.Test;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class EmailConfigTest {

    private final EmailConfig config = new EmailConfig();

    @Test
    void khongCoKhoaApiThiDungBanTatVaKhongNemKhiGui() {
        EmailSender sender = config.emailSender("https://api.resend.com", "   ", "a@example.com", Duration.ofSeconds(10));

        assertThat(sender).isInstanceOf(DisabledEmailSender.class);
        sender.send(new EmailMessage("hocvien@example.com", "Chủ đề", "Nội dung"));
    }

    @Test
    void coKhoaApiThiDungResend() {
        EmailSender sender = config.emailSender("https://api.resend.com", "khoa", "a@example.com", Duration.ofSeconds(10));

        assertThat(sender).isInstanceOf(ResendEmailSender.class);
    }

    @Test
    void coKhoaNhungThieuNguoiGuiThiDungBanTatDeKhongGuiTuDiaChiRong() {
        EmailSender sender = config.emailSender("https://api.resend.com", "khoa", "", Duration.ofSeconds(10));

        assertThat(sender).isInstanceOf(DisabledEmailSender.class);
    }
}
