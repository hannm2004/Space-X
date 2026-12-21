package vn.spacex.email;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.config.ConfigDataEnvironmentPostProcessor;
import org.springframework.core.env.StandardEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

// Ứng dụng tự nạp .env, nên test ở máy có khóa Resend thật. Cấu hình của test phải tắt email: test không gửi thư thật.
class TestEmailDisabledTest {

    @Test
    void cauHinhKhiTestKhongCoKhoaResendVaDiaChiNhanThuBao() {
        StandardEnvironment environment = new StandardEnvironment();

        ConfigDataEnvironmentPostProcessor.applyTo(environment);

        assertThat(environment.getProperty("app.email.resend.api-key")).isBlank();
        assertThat(environment.getProperty("app.email.admin-notify")).isBlank();
    }
}
