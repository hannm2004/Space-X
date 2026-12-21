package vn.spacex.email;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.net.SocketTimeoutException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

// Máy chủ Resend giả (MockRestServiceServer): test không gọi dịch vụ thật và không cần khóa thật.
class ResendEmailSenderTest {

    private static final String URL = "https://mail.test/emails";

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final ResendEmailSender sender =
            new ResendEmailSender(builder, "https://mail.test", " khoa-bi-mat ", "SPACE-X <no-reply@example.com>");

    private static final EmailMessage THU = new EmailMessage("hocvien@example.com", "Xác nhận", "Nội dung thư");

    @Test
    void guiKhoaOHeaderAuthorizationVaDungDangYeuCau() {
        server.expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer khoa-bi-mat"))
                .andExpect(jsonPath("$.from").value("SPACE-X <no-reply@example.com>"))
                .andExpect(jsonPath("$.to[0]").value("hocvien@example.com"))
                .andExpect(jsonPath("$.subject").value("Xác nhận"))
                .andExpect(jsonPath("$.text").value("Nội dung thư"))
                .andExpect(jsonPath("$.html").doesNotExist())
                .andRespond(withSuccess("{\"id\":\"abc\"}", MediaType.APPLICATION_JSON));

        sender.send(THU);

        server.verify();
    }

    @Test
    void guiKemBanHtmlKhiThuCoHtml() {
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.text").value("Nội dung thư"))
                .andExpect(jsonPath("$.html").value("<p>Nội dung thư</p>"))
                .andRespond(withSuccess("{\"id\":\"abc\"}", MediaType.APPLICATION_JSON));

        sender.send(new EmailMessage("hocvien@example.com", "Xác nhận", "Nội dung thư", "<p>Nội dung thư</p>"));

        server.verify();
    }

    @Test
    void maLoiTuMayChuNemEmailSendExceptionKhongLoKhoaHayDiaChi() {
        server.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY)
                .contentType(MediaType.APPLICATION_JSON).body("{\"message\":\"hocvien@example.com không hợp lệ\"}"));

        assertThatThrownBy(() -> sender.send(THU))
                .isInstanceOf(EmailSendException.class)
                .hasMessageContaining("422")
                .satisfies(e -> assertThat(e.getMessage()).doesNotContain("khoa-bi-mat").doesNotContain("hocvien"));
    }

    @Test
    void matKetNoiHoacQuaThoiGianNemEmailSendException() {
        server.expect(requestTo(URL)).andRespond(withException(new SocketTimeoutException("Read timed out")));

        assertThatThrownBy(() -> sender.send(THU))
                .isInstanceOf(EmailSendException.class)
                .satisfies(e -> assertThat(e.getMessage()).doesNotContain("hocvien"));
    }
}
