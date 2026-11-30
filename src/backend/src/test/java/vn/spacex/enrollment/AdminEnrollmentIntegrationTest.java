package vn.spacex.enrollment;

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
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.support.CourseRows;
import vn.spacex.user.Role;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Admin xem, cấp tay và thu hồi quyền học, trên MySQL 8.4 thật.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class AdminEnrollmentIntegrationTest {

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

    private long admin;
    private long an;
    private long binh;
    private long khoaTraPhi;
    private long khoaNhap;

    @BeforeEach
    void dungDuLieu() {
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments", "lesson_progress",
                "lessons", "courses", "users")) {
            jdbc.update("DELETE FROM " + bang);
        }
        admin = themNguoiDung("quantri@example.com", "Quản trị", "ADMIN");
        an = themNguoiDung("an@example.com", "Nguyễn An", "LEARNER");
        binh = themNguoiDung("binh@example.com", "Trần Bình", "LEARNER");
        khoaTraPhi = themKhoa("excel-nang-cao", "PAID", "PUBLISHED");
        khoaNhap = themKhoa("khoa-nhap", "PAID", "DRAFT");
        jdbc.update("""
                INSERT INTO lessons (course_id, created_by, slug, title, summary, content_md, status, sort_order)
                VALUES (?, ?, 'ham-vlookup', 'Hàm VLOOKUP', 'tom tat', 'noi dung', 'PUBLISHED', 1)""",
                khoaTraPhi, admin);
    }

    private long themNguoiDung(String email, String ten, String vaiTro) {
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES (?, 'khong-dung-de-dang-nhap', ?, ?, 'LOCAL', 1)""", email, ten, vaiTro);
        return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private long themKhoa(String slug, String loai, String trangThai) {
        long id = CourseRows.insert(jdbc, slug, "Khóa " + slug, null, 1);
        jdbc.update("UPDATE courses SET access_type = ?, status = ?, tuition_vnd = 500000 WHERE id = ?",
                loai, trangThai, id);
        return id;
    }

    private RequestPostProcessor quanTri() {
        return user(new AppUserDetails(admin, "quantri@example.com", null, "Quản trị", Role.ADMIN, true));
    }

    private static RequestPostProcessor nguoiHoc(long id) {
        return user(new AppUserDetails(id, "u" + id + "@example.com", null, "Học viên", Role.LEARNER, true));
    }

    private ResultActions cap(String email, long khoa) throws Exception {
        return mockMvc.perform(post("/api/admin/enrollments").with(quanTri()).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"courseId\":" + khoa + "}"));
    }

    private ResultActions thuHoi(long id) throws Exception {
        return mockMvc.perform(post("/api/admin/enrollments/" + id + "/revoke").with(quanTri()).with(csrf()));
    }

    private long idGhiDanh() {
        return jdbc.queryForObject("SELECT id FROM enrollments", Long.class);
    }

    private int ketQuaDocBai(long nguoiDung) throws Exception {
        return mockMvc.perform(get("/api/lessons/ham-vlookup").with(nguoiHoc(nguoiDung)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void capQuyenTayGhiNguoiCapVaMoQuyenDoc() throws Exception {
        assertThat(ketQuaDocBai(an)).isEqualTo(404);

        cap(" AN@Example.com ", khoaTraPhi)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userEmail").value("an@example.com"))
                .andExpect(jsonPath("$.userDisplayName").value("Nguyễn An"))
                .andExpect(jsonPath("$.courseTitle").value("Khóa excel-nang-cao"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andExpect(jsonPath("$.source").value("ADMIN"))
                .andExpect(jsonPath("$.grantedByName").value("Quản trị"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        assertThat(ketQuaDocBai(an)).isEqualTo(200);
        assertThat(ketQuaDocBai(binh)).isEqualTo(404);
        assertThat(jdbc.queryForObject("SELECT granted_by FROM enrollments", Long.class)).isEqualTo(admin);
    }

    @Test
    void dangCoQuyenThi409ConDaThuHoiThiMoLaiDongCu() throws Exception {
        cap("an@example.com", khoaTraPhi).andExpect(status().isCreated());
        cap("an@example.com", khoaTraPhi)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Người dùng đã có quyền học khóa này"));
        thuHoi(idGhiDanh()).andExpect(status().isOk());

        cap("an@example.com", khoaTraPhi).andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("ACTIVE"));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM enrollments", Integer.class)).isEqualTo(1);
    }

    @Test
    void emailKhongCoKhoaKhongCoKhoaNhapVaDuLieuThieuBiTuChoi() throws Exception {
        cap("khong-co@example.com", khoaTraPhi).andExpect(status().isNotFound());
        cap("an@example.com", 999_999).andExpect(status().isNotFound());
        cap("an@example.com", khoaNhap).andExpect(status().isConflict());
        for (String than : List.of("{}", "{\"email\":\"an@example.com\"}", "{\"courseId\":1}",
                "{\"email\":\"  \",\"courseId\":1}")) {
            mockMvc.perform(post("/api/admin/enrollments").with(quanTri()).with(csrf())
                            .contentType(MediaType.APPLICATION_JSON).content(than))
                    .andExpect(status().isBadRequest());
        }

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM enrollments", Integer.class)).isZero();
    }

    @Test
    void thuHoiMatQuyenDocNhungGiuTienDo() throws Exception {
        cap("an@example.com", khoaTraPhi);
        jdbc.update("INSERT INTO lesson_progress (user_id, lesson_id, status) SELECT ?, id, 'COMPLETED' FROM lessons",
                an);

        thuHoi(idGhiDanh()).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REVOKED"));

        assertThat(ketQuaDocBai(an)).isEqualTo(404);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM lesson_progress", Integer.class)).isEqualTo(1);
        thuHoi(idGhiDanh()).andExpect(status().isConflict());
        thuHoi(999_999).andExpect(status().isNotFound());
    }

    // Quyền mua bằng đơn chỉ thu hồi qua hoàn tiền, để đơn và quyền học không lệch nhau.
    @Test
    void quyenTuDonDaTraKhongThuHoiTay() throws Exception {
        jdbc.update("""
                INSERT INTO orders (code, user_id, course_id, amount_vnd, status, expires_at, paid_at, created_at)
                VALUES ('SXTEST0001', ?, ?, 500000, 'PAID', NOW(6), NOW(6), NOW(6))""", an, khoaTraPhi);
        jdbc.update("INSERT INTO enrollments (user_id, course_id, status, source) VALUES (?, ?, 'ACTIVE', 'ORDER')",
                an, khoaTraPhi);

        thuHoi(idGhiDanh()).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value(containsString("Hoàn tiền")));

        assertThat(jdbc.queryForObject("SELECT status FROM enrollments", String.class)).isEqualTo("ACTIVE");
    }

    @Test
    void danhSachMoiNhatTruocVaLocTheoKhoaTrangThaiTuKhoa() throws Exception {
        long khoaKhac = themKhoa("word", "PAID", "PUBLISHED");
        cap("an@example.com", khoaTraPhi);
        cap("binh@example.com", khoaKhac);
        thuHoi(jdbc.queryForObject("SELECT id FROM enrollments WHERE user_id = ?", Long.class, binh))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/enrollments").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[0].userEmail").value("binh@example.com"));
        mockMvc.perform(get("/api/admin/enrollments?courseId=" + khoaTraPhi).with(quanTri()))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].userEmail").value("an@example.com"));
        mockMvc.perform(get("/api/admin/enrollments?status=REVOKED").with(quanTri()))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].userEmail").value("binh@example.com"));
        mockMvc.perform(get("/api/admin/enrollments").param("q", "nguyễn").with(quanTri()))
                .andExpect(jsonPath("$.items", hasSize(1)));
        mockMvc.perform(get("/api/admin/enrollments").param("q", "%").with(quanTri()))
                .andExpect(jsonPath("$.items", hasSize(0)));
        mockMvc.perform(get("/api/admin/enrollments?size=1&page=1").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items", hasSize(1)));
        mockMvc.perform(get("/api/admin/enrollments?size=51").with(quanTri())).andExpect(status().isBadRequest());
    }

    @Test
    void chiAdminVaCanCsrf() throws Exception {
        String than = "{\"email\":\"an@example.com\",\"courseId\":" + khoaTraPhi + "}";

        mockMvc.perform(get("/api/admin/enrollments")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/enrollments").with(nguoiHoc(an))).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/enrollments").with(nguoiHoc(an)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(than)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/enrollments").with(quanTri())
                .contentType(MediaType.APPLICATION_JSON).content(than)).andExpect(status().isForbidden());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM enrollments", Integer.class)).isZero();
    }
}
