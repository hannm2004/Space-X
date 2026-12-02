package vn.spacex.common.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import vn.spacex.ai.ChatModel;
import vn.spacex.ai.ModelReply;

// Chạy trên Tomcat thật (không phải MockMvc) vì bộ lọc đọc X-Forwarded-For chỉ có ở server thật. Mô phỏng Render: proxy
// nối địa chỉ người gọi thật vào cuối X-Forwarded-For, còn phần đứng trước là do người gọi tự đặt, nên giả được. Một
// người gọi thật phải bị đếm là MỘT địa chỉ dù đổi cookie và đổi phần giả mỗi lần (N3).
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "app.proxy.trusted-hops=1",
        "app.chat.limit-per-session=1000", "app.chat.limit-per-ip=4", "app.chat.limit-global=1000",
        "app.login.max-failures-per-email=1000", "app.login.max-failures-per-ip=5", "app.login.window=15m"})
@Testcontainers
class ClientAddressSpoofingIntegrationTest {

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinhDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
    }

    @LocalServerPort
    private int port;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoBean
    private ChatModel chatModel;

    private final HttpClient client = HttpClient.newHttpClient();

    @BeforeEach
    void chuanBi() {
        jdbc.update("DELETE FROM SPRING_SESSION");
        when(chatModel.reply(any())).thenReturn(new ModelReply("Xin chào", List.of(), null));
    }

    // Mỗi yêu cầu một cặp token CSRF mới và không gửi cookie phiên: người gọi "xóa cookie" sau mỗi lần.
    private HttpResponse<String> goi(String duongDan, String json, String xForwardedFor) throws Exception {
        String xsrf = UUID.randomUUID().toString();
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + duongDan))
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .header("Content-Type", "application/json")
                .header("Cookie", "XSRF-TOKEN=" + xsrf)
                .header("X-XSRF-TOKEN", xsrf);
        if (xForwardedFor != null) {
            builder.header("X-Forwarded-For", xForwardedFor);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    // Phần đầu do người gọi tự bịa mỗi lần; phần cuối là địa chỉ thật mà proxy nối vào.
    private static String giaDanh(int lan, String diaChiThat) {
        return "203.0.113." + (10 + lan) + ", " + diaChiThat;
    }

    private static List<Integer> trangThai(List<HttpResponse<String>> phanHoi) {
        return phanHoi.stream().map(HttpResponse::statusCode).toList();
    }

    @Test
    void doiXForwardedForVaCookieMoiLanKhongNeDuocGioiHanChat() throws Exception {
        List<HttpResponse<String>> phanHoi = new ArrayList<>();
        for (int lan = 0; lan < 15; lan++) {
            phanHoi.add(goi("/api/agent/ask", "{\"message\":\"xin chào\"}", giaDanh(lan, "198.51.100.7")));
        }

        assertThat(trangThai(phanHoi)).containsExactly(
                200, 200, 200, 200, 429, 429, 429, 429, 429, 429, 429, 429, 429, 429, 429);
        assertThat(phanHoi.get(4).headers().firstValue("Retry-After")).isPresent();
    }

    @Test
    void doiXForwardedForMoiLanKhongNeDuocGioiHanDangNhapTheoDiaChi() throws Exception {
        List<HttpResponse<String>> phanHoi = new ArrayList<>();
        for (int lan = 0; lan < 9; lan++) {
            // Mỗi lần một email khác nhau để giới hạn theo email không phải là thứ chặn.
            phanHoi.add(goi("/api/auth/login",
                    "{\"email\":\"khong-co-%d@example.com\",\"password\":\"sai-mat-khau\"}".formatted(lan),
                    giaDanh(lan, "198.51.100.8")));
        }

        assertThat(trangThai(phanHoi)).containsExactly(401, 401, 401, 401, 401, 429, 429, 429, 429);
    }

    @Test
    void moiDiaChiThatCoBoDemRieng() throws Exception {
        for (int lan = 0; lan < 5; lan++) {
            goi("/api/auth/login", "{\"email\":\"a%d@example.com\",\"password\":\"sai\"}".formatted(lan),
                    giaDanh(lan, "198.51.100.20"));
        }

        assertThat(goi("/api/auth/login", "{\"email\":\"b@example.com\",\"password\":\"sai\"}",
                giaDanh(1, "198.51.100.20")).statusCode()).isEqualTo(429);
        assertThat(goi("/api/auth/login", "{\"email\":\"c@example.com\",\"password\":\"sai\"}",
                giaDanh(1, "198.51.100.21")).statusCode()).isEqualTo(401);
    }

    // Không có X-Forwarded-For thì dùng địa chỉ kết nối trực tiếp, không phải "không có địa chỉ nào".
    @Test
    void khongCoXForwardedForThiDemTheoDiaChiKetNoi() throws Exception {
        List<HttpResponse<String>> phanHoi = new ArrayList<>();
        for (int lan = 0; lan < 6; lan++) {
            phanHoi.add(goi("/api/agent/ask", "{\"message\":\"xin chào\"}", null));
        }

        assertThat(trangThai(phanHoi)).containsExactly(200, 200, 200, 200, 429, 429);
    }

    // Khách hỏi chat không cần phiên nên không được ghi thêm dòng nào vào bảng session trong MySQL.
    @Test
    void khachHoiChatKhongTaoPhienTrongMySql() throws Exception {
        Long truoc = jdbc.queryForObject("SELECT COUNT(*) FROM SPRING_SESSION", Long.class);

        HttpResponse<String> phanHoi = goi("/api/agent/ask", "{\"message\":\"xin chào\"}",
                giaDanh(1, "198.51.100.30"));

        assertThat(phanHoi.statusCode()).isEqualTo(200);
        assertThat(phanHoi.headers().allValues("Set-Cookie")).noneMatch(c -> c.startsWith("SESSION="));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM SPRING_SESSION", Long.class)).isEqualTo(truoc);
    }
}
