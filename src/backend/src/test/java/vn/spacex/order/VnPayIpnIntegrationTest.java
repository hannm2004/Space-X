package vn.spacex.order;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.support.CourseRows;
import vn.spacex.user.Role;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// IPN của VNPay đi qua SecurityConfig thật và MySQL 8.4 thật. Cấu hình cổng bằng mã và khóa giả: không có lời gọi mạng nào,
// test tự ký thông báo như VNPay sẽ ký.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class VnPayIpnIntegrationTest {

    private static final String BI_MAT = "bi-mat-thu-nghiem";
    private static final long HOC_PHI = 1_500_000;

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinh(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("app.vnpay.tmn-code", () -> "TMNTEST");
        registry.add("app.vnpay.hash-secret", () -> BI_MAT);
        registry.add("app.vnpay.pay-url", () -> "https://pay.test/vpcpay.html");
        registry.add("app.base-url", () -> "https://spacex.test");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private long hocSinh;
    private long khoa;
    private String maDon;

    @BeforeEach
    void dungDuLieu() throws Exception {
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments", "lesson_progress",
                "lessons", "courses", "users")) {
            jdbc.update("DELETE FROM " + bang);
        }
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES ('an@example.com', 'khong-dung-de-dang-nhap', 'Học sinh An', 'LEARNER', 'LOCAL', 1)""");
        hocSinh = jdbc.queryForObject("SELECT id FROM users WHERE email = 'an@example.com'", Long.class);
        khoa = CourseRows.insert(jdbc, "excel-nang-cao", "Excel nâng cao", null, 1);
        jdbc.update("UPDATE courses SET access_type = 'PAID', status = 'PUBLISHED', tuition_vnd = ? WHERE id = ?",
                HOC_PHI, khoa);
        String than = mockMvc.perform(post("/api/orders").with(nguoiHoc()).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":" + khoa + "}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        maDon = JsonPath.read(than, "$.code");
    }

    private RequestPostProcessor nguoiHoc() {
        return user(new AppUserDetails(hocSinh, "an@example.com", null, "Học sinh An", Role.LEARNER, true));
    }

    private Map<String, String> thongBao(long soTien) {
        Map<String, String> p = new LinkedHashMap<>();
        p.put("vnp_TmnCode", "TMNTEST");
        p.put("vnp_Amount", String.valueOf(soTien * 100));
        p.put("vnp_TxnRef", maDon);
        p.put("vnp_TransactionNo", "14000001");
        p.put("vnp_ResponseCode", "00");
        p.put("vnp_TransactionStatus", "00");
        p.put("vnp_SecureHash", ky(p));
        return p;
    }

    private static String ky(Map<String, String> params) {
        String duLieu = new TreeMap<>(params).entrySet().stream()
                .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII))
                .collect(Collectors.joining("&"));
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(BI_MAT.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(duLieu.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    // Không gắn người dùng và không gắn CSRF: đúng như máy chủ VNPay gọi tới.
    private ResultActions goiIpn(Map<String, String> params) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/payments/vnpay/ipn");
        params.forEach(request::param);
        return mockMvc.perform(request);
    }

    private String trangThaiDon() {
        return jdbc.queryForObject("SELECT status FROM orders WHERE code = ?", String.class, maDon);
    }

    private int dem(String bang) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM " + bang, Integer.class);
    }

    @Test
    void ipnHopLeDoiDonSangPaidCapQuyenVaChiTinhMotLan() throws Exception {
        goiIpn(thongBao(HOC_PHI)).andExpect(status().isOk()).andExpect(jsonPath("$.RspCode").value("00"));
        goiIpn(thongBao(HOC_PHI)).andExpect(status().isOk()).andExpect(jsonPath("$.RspCode").value("02"));

        assertThat(trangThaiDon()).isEqualTo("PAID");
        assertThat(dem("payments")).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT method FROM payments", String.class)).isEqualTo("VNPAY");
        assertThat(jdbc.queryForObject(
                "SELECT COUNT(*) FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'ACTIVE'",
                Integer.class, hocSinh, khoa)).isEqualTo(1);
    }

    @Test
    void ipnSaiChuKyKhongDoiGi() throws Exception {
        Map<String, String> giaMao = thongBao(HOC_PHI);
        giaMao.put("vnp_SecureHash", "00");

        goiIpn(giaMao).andExpect(status().isOk()).andExpect(jsonPath("$.RspCode").value("97"));

        assertThat(trangThaiDon()).isEqualTo("PENDING_PAYMENT");
        assertThat(dem("payments")).isZero();
        assertThat(dem("enrollments")).isZero();
    }

    @Test
    void ipnSaiSoTienKhongDoiDonNhungCoNhatKy() throws Exception {
        goiIpn(thongBao(1_000)).andExpect(jsonPath("$.RspCode").value("04"));

        assertThat(trangThaiDon()).isEqualTo("PENDING_PAYMENT");
        assertThat(dem("payments")).isZero();
        assertThat(jdbc.queryForObject("SELECT result FROM payment_events", String.class)).isEqualTo("AMOUNT_MISMATCH");
    }

    @Test
    void chuDonLayDuocDuongDanTraTienConKhachThiKhong() throws Exception {
        mockMvc.perform(get("/api/payments/options").with(nguoiHoc()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.vnpay").value(true));
        mockMvc.perform(post("/api/orders/" + maDon + "/vnpay").with(nguoiHoc()).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.url", startsWith("https://pay.test/vpcpay.html?")));
        mockMvc.perform(post("/api/orders/" + maDon + "/vnpay").with(csrf()))
                .andExpect(status().isUnauthorized());
    }
}
