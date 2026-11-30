package vn.spacex.enrollment;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.support.CourseRows;
import vn.spacex.user.Role;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// "Học miễn phí" và "Khóa học của tôi" (D40, B3) qua HTTP trên MySQL 8.4 thật.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class EnrollmentIntegrationTest {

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

    private long hocSinh;
    private long nguoiKhac;
    private long khoaMienPhi;
    private long khoaTraPhi;

    @BeforeEach
    void dungDuLieu() {
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments", "lesson_progress",
                "lessons", "courses", "users")) {
            jdbc.update("DELETE FROM " + bang);
        }
        hocSinh = themNguoiDung("an@example.com");
        nguoiKhac = themNguoiDung("binh@example.com");
        khoaMienPhi = themKhoa("tin-hoc-co-ban", "FREE", "PUBLISHED");
        khoaTraPhi = themKhoa("excel-nang-cao", "PAID", "PUBLISHED");
    }

    private long themNguoiDung(String email) {
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES (?, 'khong-dung-de-dang-nhap', 'Học sinh', 'LEARNER', 'LOCAL', 1)""", email);
        return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private long themKhoa(String slug, String loai, String trangThai) {
        long id = CourseRows.insert(jdbc, slug, "Khóa " + slug, null, 1);
        jdbc.update("UPDATE courses SET access_type = ?, status = ? WHERE id = ?", loai, trangThai, id);
        return id;
    }

    private void themGhiDanh(long nguoiDung, long khoa, String trangThai, String nguon) {
        jdbc.update("INSERT INTO enrollments (user_id, course_id, status, source) VALUES (?, ?, ?, ?)",
                nguoiDung, khoa, trangThai, nguon);
    }

    private static RequestPostProcessor nguoiHoc(long id) {
        return user(new AppUserDetails(id, "u" + id + "@example.com", null, "Học sinh", Role.LEARNER, true));
    }

    private ResultActions hocMienPhi(long nguoiDung, String slug) throws Exception {
        return mockMvc.perform(post("/api/courses/" + slug + "/enroll").with(nguoiHoc(nguoiDung)).with(csrf()));
    }

    private ResultActions khoaCuaToi(long nguoiDung) throws Exception {
        return mockMvc.perform(get("/api/me/courses").with(nguoiHoc(nguoiDung)));
    }

    private int soGhiDanh() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM enrollments", Integer.class);
    }

    @Test
    void hocMienPhiTaoMotGhiDanhNguonFree() throws Exception {
        hocMienPhi(hocSinh, "tin-hoc-co-ban").andExpect(status().isNoContent());

        assertThat(jdbc.queryForMap("SELECT user_id, course_id, status, source, granted_by FROM enrollments"))
                .containsEntry("user_id", hocSinh).containsEntry("course_id", khoaMienPhi)
                .containsEntry("status", "ACTIVE").containsEntry("source", "FREE").containsEntry("granted_by", null);
    }

    @Test
    void bamHaiLanKhongTaoThemDong() throws Exception {
        hocMienPhi(hocSinh, "tin-hoc-co-ban").andExpect(status().isNoContent());
        hocMienPhi(hocSinh, "tin-hoc-co-ban").andExpect(status().isNoContent());

        assertThat(soGhiDanh()).isEqualTo(1);
    }

    @Test
    void ghiDanhDangHieuLucGiuNguyenNguon() throws Exception {
        themGhiDanh(hocSinh, khoaMienPhi, "ACTIVE", "MIGRATION");

        hocMienPhi(hocSinh, "tin-hoc-co-ban").andExpect(status().isNoContent());

        assertThat(jdbc.queryForObject("SELECT source FROM enrollments", String.class)).isEqualTo("MIGRATION");
    }

    @Test
    void ghiDanhDaThuHoiOKhoaMienPhiDuocMoLai() throws Exception {
        themGhiDanh(hocSinh, khoaMienPhi, "REVOKED", "ORDER");

        hocMienPhi(hocSinh, "tin-hoc-co-ban").andExpect(status().isNoContent());

        assertThat(jdbc.queryForMap("SELECT status, source FROM enrollments"))
                .containsEntry("status", "ACTIVE").containsEntry("source", "FREE");
    }

    // Không có đường tắt vào khóa trả phí: không thêm dòng, và cũng không mở lại dòng đã thu hồi.
    @Test
    void khoaTraPhiTra409VaKhongCapQuyen() throws Exception {
        hocMienPhi(hocSinh, "excel-nang-cao")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Khóa học này cần mua trước khi học"));
        assertThat(soGhiDanh()).isZero();

        themGhiDanh(hocSinh, khoaTraPhi, "REVOKED", "ORDER");
        hocMienPhi(hocSinh, "excel-nang-cao").andExpect(status().isConflict());
        assertThat(jdbc.queryForObject("SELECT status FROM enrollments", String.class)).isEqualTo("REVOKED");
    }

    @Test
    void khoaNhapDaLuuTruVaKhongTonTaiCungTra404() throws Exception {
        themKhoa("khoa-nhap", "FREE", "DRAFT");
        themKhoa("khoa-cu", "FREE", "ARCHIVED");

        for (String slug : List.of("khoa-nhap", "khoa-cu", "khong-co")) {
            hocMienPhi(hocSinh, slug).andExpect(status().isNotFound());
        }
        assertThat(soGhiDanh()).isZero();
    }

    @Test
    void khachVaYeuCauThieuCsrfKhongGhiDanhDuoc() throws Exception {
        mockMvc.perform(post("/api/courses/tin-hoc-co-ban/enroll").with(csrf()))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/courses/tin-hoc-co-ban/enroll").with(nguoiHoc(hocSinh)))
                .andExpect(status().isForbidden());
        assertThat(soGhiDanh()).isZero();
    }

    @Test
    void khoaCuaToiChiGomGhiDanhHieuLucCuaChinhMinhMoiNhatTruoc() throws Exception {
        long daLuuTru = themKhoa("khoa-cu", "PAID", "ARCHIVED");
        long daThuHoi = themKhoa("khoa-thu-hoi", "PAID", "PUBLISHED");
        long nhap = themKhoa("khoa-nhap", "FREE", "DRAFT");
        themGhiDanh(hocSinh, daLuuTru, "ACTIVE", "ORDER");
        themGhiDanh(hocSinh, khoaMienPhi, "ACTIVE", "FREE");
        themGhiDanh(hocSinh, daThuHoi, "REVOKED", "ORDER");
        themGhiDanh(hocSinh, nhap, "ACTIVE", "FREE");
        themGhiDanh(nguoiKhac, khoaTraPhi, "ACTIVE", "ORDER");

        khoaCuaToi(hocSinh)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].courseSlug", contains("tin-hoc-co-ban", "khoa-cu")))
                .andExpect(jsonPath("$[0].courseId").value(khoaMienPhi))
                .andExpect(jsonPath("$[0].courseTitle").value("Khóa tin-hoc-co-ban"))
                .andExpect(jsonPath("$[0].accessType").value("FREE"))
                .andExpect(jsonPath("$[0].source").value("FREE"))
                .andExpect(jsonPath("$[0].userId").doesNotExist());
    }

    @Test
    void chuaGhiDanhKhoaNaoThiDanhSachRong() throws Exception {
        khoaCuaToi(hocSinh).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void khachKhongXemDuocKhoaCuaToi() throws Exception {
        mockMvc.perform(get("/api/me/courses")).andExpect(status().isUnauthorized());
    }

    @Test
    void danhSachKhoaCongKhaiChoBietLoaiKhoa() throws Exception {
        mockMvc.perform(get("/api/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.slug == 'tin-hoc-co-ban')].accessType", contains("FREE")))
                .andExpect(jsonPath("$[?(@.slug == 'excel-nang-cao')].accessType", contains("PAID")));
    }
}
