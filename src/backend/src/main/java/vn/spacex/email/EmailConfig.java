package vn.spacex.email;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;

// Chọn bản gửi thư theo cấu hình: có RESEND_API_KEY và EMAIL_FROM thì gửi thật qua Resend, thiếu một trong hai thì tắt
// (không lỗi khởi động, để máy dev và CI chạy được mà không cần tài khoản).
@Configuration
public class EmailConfig {

    @Bean
    EmailSender emailSender(@Value("${app.email.resend.base-url}") String baseUrl,
                            @Value("${app.email.resend.api-key}") String apiKey,
                            @Value("${app.email.from}") String from,
                            @Value("${app.email.timeout}") Duration timeout) {
        if (apiKey.isBlank() || from.isBlank()) {
            return new DisabledEmailSender();
        }
        JdkClientHttpRequestFactory factory =
                new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(timeout).build());
        factory.setReadTimeout(timeout);
        return new ResendEmailSender(RestClient.builder().requestFactory(factory), baseUrl, apiKey, from);
    }
}
