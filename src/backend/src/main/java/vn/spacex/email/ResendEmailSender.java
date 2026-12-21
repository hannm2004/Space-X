package vn.spacex.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

// Gửi thư qua API HTTPS của Resend bằng RestClient có sẵn, không thêm thư viện. Khóa đi trong header Authorization. Log và
// thông báo lỗi chỉ ghi mã trạng thái: thân yêu cầu có địa chỉ và nội dung thư, thân phản hồi có thể lặp lại địa chỉ.
public class ResendEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailSender.class);

    private final RestClient client;
    private final String apiKey;
    private final String from;

    ResendEmailSender(RestClient.Builder builder, String baseUrl, String apiKey, String from) {
        this(builder.baseUrl(baseUrl).build(), apiKey, from);
    }

    ResendEmailSender(RestClient client, String apiKey, String from) {
        this.client = client;
        this.apiKey = apiKey.strip();
        this.from = from.strip();
    }

    @Override
    public void send(EmailMessage message) {
        Map<String, Object> body = new HashMap<>();
        body.put("from", from);
        body.put("to", List.of(message.to()));
        body.put("subject", message.subject());
        body.put("text", message.text());
        if (message.html() != null) {
            body.put("html", message.html());
        }
        try {
            client.post()
                    .uri("/emails")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            log.warn("Resend trả mã {}", status);
            throw new EmailSendException("Resend trả mã " + status);
        } catch (RestClientException e) {
            log.warn("Không gọi được Resend: {}", e.getClass().getSimpleName());
            throw new EmailSendException("Không gọi được Resend");
        }
    }
}
