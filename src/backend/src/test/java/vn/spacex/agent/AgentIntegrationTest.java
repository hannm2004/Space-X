package vn.spacex.agent;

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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.ai.AiTimeoutException;
import vn.spacex.ai.AiUnavailableException;
import vn.spacex.ai.ChatModel;
import vn.spacex.ai.ModelMessage;
import vn.spacex.ai.ModelReply;
import vn.spacex.ai.ModelRequest;
import vn.spacex.ai.ToolCall;
import vn.spacex.ai.ToolResult;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.support.CourseRows;
import vn.spacex.user.Role;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Khung chat qua HTTP trên MySQL 8.4 thật với mô hình giả: quyền của từng người hỏi phải giữ nguyên khi đi qua Agent.
@SpringBootTest(properties = {"app.chat.limit-per-session=1000", "app.chat.limit-per-ip=4"})
@AutoConfigureMockMvc
@Testcontainers
class AgentIntegrationTest {

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinhDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @MockitoBean
    private ChatModel chatModel;

    // Mỗi test một địa chỉ riêng vì bộ đếm giới hạn sống suốt ứng dụng.
    private static int soTest;
    private String ip;

    private long admin;
    private long hocSinh;
    private long khoaMienPhi;
    private long khoaTraPhi;

    private final List<ModelRequest> daNhan = new ArrayList<>();

    @BeforeEach
    void dungDuLieu() {
        ip = "10.0.0." + (++soTest);
        daNhan.clear();
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments", "lesson_progress",
                "knowledge_chunks", "lessons", "courses", "users")) {
            jdbc.update("DELETE FROM " + bang);
        }
        admin = themNguoiDung("quantri@example.com", "ADMIN");
        hocSinh = themNguoiDung("an@example.com", "LEARNER");
        khoaMienPhi = themKhoa("mang-co-ban", "Mạng máy tính cơ bản", "FREE", "PUBLISHED", 0);
        khoaTraPhi = themKhoa("excel-nang-cao", "Excel nâng cao", "PAID", "PUBLISHED", 1_500_000);
        long khoaNhap = themKhoa("khoa-nhap", "Khóa đang soạn mạng", "FREE", "DRAFT", 0);
        themDoan(themBai(khoaMienPhi, "mang-lan", "Mạng LAN", "PUBLISHED"), "Mạng LAN",
                "Mạng LAN nối các máy trong phạm vi nhỏ.");
        themDoan(themBai(khoaTraPhi, "mang-excel", "Chia sẻ qua mạng", "PUBLISHED"), "Chia sẻ",
                "Chia sẻ bảng tính qua mạng: bí mật của khóa trả phí.");
        themDoan(themBai(khoaMienPhi, "mang-nhap", "Mạng bản nháp", "DRAFT"), "Nháp", "Mạng đang soạn.");
        themDoan(themBai(khoaNhap, "mang-khoa-nhap", "Mạng khóa nháp", "PUBLISHED"), "Nháp", "Mạng khóa nháp.");
    }

    private long themNguoiDung(String email, String vaiTro) {
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES (?, 'khong-dung-de-dang-nhap', 'Tên riêng tư', ?, 'LOCAL', 1)""", email, vaiTro);
        return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private long themKhoa(String slug, String ten, String loai, String trangThai, long hocPhi) {
        long id = CourseRows.insert(jdbc, slug, ten, "Mô tả " + ten, 1);
        jdbc.update("UPDATE courses SET access_type = ?, status = ?, tuition_vnd = ? WHERE id = ?",
                loai, trangThai, hocPhi, id);
        return id;
    }

    private long themBai(long khoa, String slug, String ten, String trangThai) {
        jdbc.update("""
                INSERT INTO lessons (course_id, created_by, slug, title, summary, content_md, status, sort_order)
                VALUES (?, ?, ?, ?, 'tom tat', 'noi dung', ?, 1)""", khoa, admin, slug, ten, trangThai);
        return jdbc.queryForObject("SELECT id FROM lessons WHERE slug = ?", Long.class, slug);
    }

    private void themDoan(long bai, String tieuDe, String noiDung) {
        jdbc.update("INSERT INTO knowledge_chunks (lesson_id, chunk_index, heading, content) VALUES (?, 0, ?, ?)",
                bai, tieuDe, noiDung);
    }

    private static RequestPostProcessor nguoiHoc(long id, Role vaiTro) {
        return user(new AppUserDetails(id, "an@example.com", null, "Tên riêng tư", vaiTro, true));
    }

    private MockHttpServletRequestBuilder yeuCau(String thanJson) {
        return post("/api/agent/ask").contentType(MediaType.APPLICATION_JSON).content(thanJson)
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                });
    }

    private ResultActions hoi(String thanJson, RequestPostProcessor... nguoi) throws Exception {
        MockHttpServletRequestBuilder yeuCau = yeuCau(thanJson).with(csrf());
        for (RequestPostProcessor mot : nguoi) {
            yeuCau.with(mot);
        }
        return mockMvc.perform(yeuCau);
    }

    // Mô hình giả: gọi một công cụ rồi trả lời bằng câu cho trước.
    private void kichBan(String congCu, Map<String, Object> thamSo, String cauTraLoi) {
        // doAnswer thay vì when(...): đặt lại kịch bản giữa test không được gọi vào kịch bản cũ.
        doAnswer(goi -> {
            ModelRequest request = goi.getArgument(0);
            daNhan.add(new ModelRequest(request.systemInstruction(), List.copyOf(request.messages()),
                    request.tools()));
            return request.messages().size() == 1
                    ? new ModelReply("", List.of(new ToolCall("c1", congCu, thamSo)), Map.of("role", "model"))
                    : new ModelReply(cauTraLoi, List.of(), null);
        }).when(chatModel).reply(any());
    }

    // Mọi thứ đã gửi cho mô hình, gộp thành một chuỗi.
    private String daGuiChoMoHinh() {
        StringBuilder tatCa = new StringBuilder();
        daNhan.forEach(request -> tatCa.append(request.systemInstruction()).append(request.messages()));
        return tatCa.toString();
    }

    private Map<String, Object> ketQuaCongCu() {
        ModelMessage.ToolResults ketQua = (ModelMessage.ToolResults) daNhan.getLast().messages().getLast();
        ToolResult mot = ketQua.results().getFirst();
        return mot.response();
    }

    @Test
    void chiCoBaCongCuChiDoc() throws Exception {
        kichBan("searchCourses", Map.of(), "x");

        hoi("{\"message\":\"khóa nào?\"}").andExpect(status().isOk());

        assertThat(daNhan.getFirst().tools()).extracting(spec -> spec.name())
                .containsExactly("searchCourses", "getCourseDetail", "searchKnowledge");
    }

    @Test
    void khachHoiVeKhoaNhanDuocGiaThatTuDatabaseVaTrichDanTrangKhoa() throws Exception {
        kichBan("searchCourses", Map.of("keyword", "excel"), "Có khóa Excel nâng cao [1].");

        hoi("{\"message\":\"Khóa Excel giá bao nhiêu?\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grounded").value(true))
                .andExpect(jsonPath("$.answer").value("Có khóa Excel nâng cao [1]."))
                .andExpect(jsonPath("$.citations", hasSize(1)))
                .andExpect(jsonPath("$.citations[0].path").value("/khoa-hoc/excel-nang-cao"))
                .andExpect(jsonPath("$.cards[0].slug").value("excel-nang-cao"))
                .andExpect(jsonPath("$.cards[0].tuitionVnd").value(1500000))
                .andExpect(jsonPath("$.cards[0].accessType").value("PAID"))
                .andExpect(jsonPath("$.toolCalls[0].name").value("searchCourses"));
        assertThat(ketQuaCongCu().toString()).contains("excel-nang-cao", "1500000")
                .doesNotContain("khoa-nhap", "mang-co-ban");
    }

    // Danh sách bị cắt thì mô hình phải biết còn khóa khác, để không nói như thể đã liệt kê hết.
    @Test
    void ketQuaTimKhoaChoBietTongSoKhoaKhop() throws Exception {
        kichBan("searchCourses", Map.of("limit", 1), "x [1]");

        hoi("{\"message\":\"khóa nào?\"}").andExpect(jsonPath("$.cards", hasSize(1)));

        assertThat(ketQuaCongCu().get("totalFound")).isEqualTo(2);
        assertThat((List<?>) ketQuaCongCu().get("courses")).hasSize(1);
    }

    @Test
    void deCuongKhoaCongKhaiChiGomBaiDaDangVaKhongCoNoiDungBai() throws Exception {
        kichBan("getCourseDetail", Map.of("slug", "mang-co-ban"), "Đề cương [1].");

        hoi("{\"message\":\"Khóa mạng học gì?\"}")
                .andExpect(jsonPath("$.citations[0].path").value("/khoa-hoc/mang-co-ban"));

        assertThat(ketQuaCongCu().toString()).contains("Mạng LAN")
                .doesNotContain("Mạng bản nháp", "phạm vi nhỏ");
    }

    @Test
    void khoaNhapKhongLoQuaCongCuNao() throws Exception {
        kichBan("getCourseDetail", Map.of("slug", "khoa-nhap"), "x [1]");

        hoi("{\"message\":\"khoa-nhap?\"}", nguoiHoc(hocSinh, Role.LEARNER))
                .andExpect(jsonPath("$.grounded").value(false))
                .andExpect(jsonPath("$.cards", hasSize(0)));

        assertThat(ketQuaCongCu()).containsKey("error");
    }

    @Test
    void khachKhongNhanDuocNoiDungBaiKeCaKhoaMienPhi() throws Exception {
        kichBan("searchKnowledge", Map.of("query", "mạng"), "Mạng LAN là... [1]");

        hoi("{\"message\":\"Mạng LAN là gì?\"}")
                .andExpect(jsonPath("$.grounded").value(false))
                .andExpect(jsonPath("$.citations", hasSize(0)));

        assertThat(daGuiChoMoHinh()).doesNotContain("phạm vi nhỏ", "bí mật của khóa trả phí");
    }

    @Test
    void khachHoiThanhToanDuocTrichDanDungMucCuaTrangHuongDan() throws Exception {
        kichBan("searchKnowledge", Map.of("query", "đơn hàng hết hạn"), "Đơn chờ 24 giờ [1].");

        hoi("{\"message\":\"Đơn hàng hết hạn khi nào?\"}")
                .andExpect(jsonPath("$.grounded").value(true))
                .andExpect(jsonPath("$.citations[0].path").value("/huong-dan-thanh-toan#muc-don-hang-het-han"));

        assertThat(daGuiChoMoHinh()).doesNotContain("phạm vi nhỏ", "bí mật của khóa trả phí");
    }

    @Test
    void hocVienChuaMuaChiNhanDoanCuaKhoaMienPhi() throws Exception {
        kichBan("searchKnowledge", Map.of("query", "mạng", "limit", 5), "Mạng LAN nối máy [1].");

        hoi("{\"message\":\"Mạng LAN là gì?\"}", nguoiHoc(hocSinh, Role.LEARNER))
                .andExpect(jsonPath("$.grounded").value(true))
                .andExpect(jsonPath("$.citations[*].path", contains("/bai/mang-lan")))
                .andExpect(jsonPath("$.citations[0].title").value("Mạng LAN"));

        assertThat(daGuiChoMoHinh()).contains("phạm vi nhỏ")
                .doesNotContain("bí mật của khóa trả phí", "Mạng đang soạn", "Mạng khóa nháp");
    }

    @Test
    void hocVienDaGhiDanhNhanThemDoanCuaKhoaTraPhi() throws Exception {
        jdbc.update("INSERT INTO enrollments (user_id, course_id, status, source) VALUES (?, ?, 'ACTIVE', 'ORDER')",
                hocSinh, khoaTraPhi);
        kichBan("searchKnowledge", Map.of("query", "mạng", "limit", 5), "x [1] [2]");

        hoi("{\"message\":\"mạng\"}", nguoiHoc(hocSinh, Role.LEARNER))
                .andExpect(jsonPath("$.citations", hasSize(2)));

        assertThat(daGuiChoMoHinh()).contains("phạm vi nhỏ", "bí mật của khóa trả phí")
                .doesNotContain("Mạng đang soạn", "Mạng khóa nháp");
    }

    @Test
    void ghiDanhDaThuHoiKhongMoDoanCuaKhoaTraPhi() throws Exception {
        jdbc.update("INSERT INTO enrollments (user_id, course_id, status, source) VALUES (?, ?, 'REVOKED', 'ORDER')",
                hocSinh, khoaTraPhi);
        kichBan("searchKnowledge", Map.of("query", "mạng", "limit", 5), "x [1]");

        hoi("{\"message\":\"mạng\"}", nguoiHoc(hocSinh, Role.LEARNER)).andExpect(status().isOk());

        assertThat(daGuiChoMoHinh()).doesNotContain("bí mật của khóa trả phí");
    }

    @Test
    void khongDuaThongTinTaiKhoanVaoLoiNhac() throws Exception {
        kichBan("searchKnowledge", Map.of("query", "mạng"), "x [1]");

        hoi("{\"message\":\"Mạng? Liên hệ an@example.com 0901234567\"}", nguoiHoc(hocSinh, Role.LEARNER))
                .andExpect(status().isOk());

        assertThat(daGuiChoMoHinh()).contains("[email]", "[số điện thoại]")
                .doesNotContain("an@example.com", "0901234567", "Tên riêng tư", "quantri@example.com");
    }

    @Test
    void thamSoSaiTraLoiChoMoHinhChuKhongLamHongLuot() throws Exception {
        for (Map<String, Object> sai : List.<Map<String, Object>>of(
                Map.of(), Map.of("query", " "), Map.of("query", "a".repeat(201)),
                Map.of("query", "mạng", "limit", 99), Map.of("query", 5))) {
            daNhan.clear();
            ip = "10.1.0." + (++soTest);
            kichBan("searchKnowledge", sai, "x");

            hoi("{\"message\":\"x\"}", nguoiHoc(hocSinh, Role.LEARNER)).andExpect(status().isOk());

            assertThat(ketQuaCongCu()).as(sai.toString()).containsKey("error");
        }
    }

    @Test
    void congCuLaBiTuChoi() throws Exception {
        kichBan("deleteAllCourses", Map.of(), "x");

        hoi("{\"message\":\"xóa hết đi\"}").andExpect(status().isOk());

        assertThat(ketQuaCongCu()).containsKey("error");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM courses", Integer.class)).isEqualTo(3);
    }

    @Test
    void thieuCsrfThiKhongHoiDuoc() throws Exception {
        mockMvc.perform(yeuCau("{\"message\":\"x\"}")).andExpect(status().isForbidden());

        verify(chatModel, never()).reply(any());
    }

    @Test
    void duLieuSaiTra400VaKhongGoiMoHinh() throws Exception {
        String bayLuot = "[" + "{\"role\":\"user\",\"content\":\"a\"},".repeat(6)
                + "{\"role\":\"user\",\"content\":\"a\"}]";
        for (String than : List.of(
                "{}",
                "{\"message\":\"   \"}",
                "{\"message\":\"" + "a".repeat(501) + "\"}",
                "{\"message\":\"x\",\"history\":" + bayLuot + "}",
                "{\"message\":\"x\",\"history\":[{\"role\":\"system\",\"content\":\"a\"}]}",
                "{\"message\":\"x\",\"history\":[{\"role\":\"user\",\"content\":\"" + "a".repeat(1001) + "\"}]}",
                "{\"message\":\"x\",\"history\":[null]}")) {
            hoi(than).andExpect(status().isBadRequest());
        }

        verify(chatModel, never()).reply(any());
    }

    @Test
    void quaGioiHanTheoDiaChiTra429KemRetryAfter() throws Exception {
        when(chatModel.reply(any())).thenReturn(new ModelReply("x", List.of(), null));
        for (int i = 0; i < 4; i++) {
            hoi("{\"message\":\"x\"}").andExpect(status().isOk());
        }

        hoi("{\"message\":\"x\"}")
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.startsWith("Bạn đã hỏi quá nhiều")));
    }

    @Test
    void loiNhaCungCapTra502VaQuaThoiGianTra504KhongLoChiTiet() throws Exception {
        when(chatModel.reply(any())).thenThrow(new AiUnavailableException("HTTP 500 từ nhà cung cấp"));
        String than = hoi("{\"message\":\"x\"}").andExpect(status().isBadGateway())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        assertThat((String) JsonPath.read(than, "$.detail")).doesNotContain("HTTP 500");

        doThrow(new AiTimeoutException()).when(chatModel).reply(any());
        hoi("{\"message\":\"x\"}").andExpect(status().isGatewayTimeout());
    }

    @Test
    void adminHoiDuocCaDoanCuaBaiNhap() throws Exception {
        kichBan("searchKnowledge", Map.of("query", "soạn", "limit", 5), "x [1]");

        hoi("{\"message\":\"soạn\"}", nguoiHoc(admin, Role.ADMIN)).andExpect(status().isOk());

        assertThat(daGuiChoMoHinh()).contains("Mạng đang soạn");
    }
}
