package vn.spacex.dashboard;

import jakarta.servlet.http.Cookie;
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
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.support.CourseRows;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Cả ứng dụng với MySQL 8.4 thật: các câu truy vấn đếm và nhóm chỉ kiểm chứng được trên database thật.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class DashboardIntegrationTest {

    private static final String ADMIN_EMAIL = "quan.tri@example.com";
    private static final String ADMIN_MAT_KHAU = "mat-khau-quan-tri-1";
    private static final String HS_MAT_KHAU = "matkhau123";

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinh(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("app.admin.email", () -> ADMIN_EMAIL);
        registry.add("app.admin.password", () -> ADMIN_MAT_KHAU);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private long adminId;

    // Giữ ADMIN đầu tiên (tạo một lần lúc khởi động); xóa mọi dữ liệu khác theo thứ tự khóa ngoại.
    @BeforeEach
    void donDuLieu() {
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments")) {
            jdbc.update("DELETE FROM " + bang);
        }
        jdbc.update("DELETE FROM lesson_progress");
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM courses");
        jdbc.update("DELETE FROM users WHERE email <> ?", ADMIN_EMAIL);
        jdbc.update("UPDATE users SET created_at = ? WHERE email = ?", LocalDateTime.now().minusDays(100), ADMIN_EMAIL);
        adminId = jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, ADMIN_EMAIL);
    }

    private Cookie dangNhap(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"%s"}""".formatted(email, password))).andReturn();
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        return result.getResponse().getCookie("SESSION");
    }

    private long dangKy(String email, int ngayTruoc) throws Exception {
        mockMvc.perform(post("/api/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"displayName":"Học sinh","email":"%s","password":"%s","confirmPassword":"%s"}"""
                                .formatted(email, HS_MAT_KHAU, HS_MAT_KHAU)))
                .andExpect(status().isCreated());
        jdbc.update("UPDATE users SET created_at = ? WHERE email = ?", LocalDateTime.now().minusDays(ngayTruoc), email);
        return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private long themKhoa(String slug, String title, int sortOrder) {
        return CourseRows.insert(jdbc, slug, title, null, sortOrder);
    }

    private long themBai(long courseId, String slug, String status) {
        jdbc.update("INSERT INTO lessons (course_id, created_by, slug, title, content_md, status) "
                + "VALUES (?, ?, ?, ?, 'Nội dung', ?)", courseId, adminId, slug, "Bài " + slug, status);
        return jdbc.queryForObject("SELECT id FROM lessons WHERE slug = ?", Long.class, slug);
    }

    private void themTienDo(long userId, long lessonId, String status) {
        jdbc.update("INSERT INTO lesson_progress (user_id, lesson_id, status) VALUES (?, ?, ?)",
                userId, lessonId, status);
    }

    private void themDon(String ma, long userId, long courseId, long soTien, String trangThai, int ngayTruoc) {
        LocalDateTime luc = LocalDateTime.now(ZoneOffset.UTC).minusDays(ngayTruoc);
        jdbc.update("""
                INSERT INTO orders (code, user_id, course_id, amount_vnd, status, expires_at, paid_at, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""", ma, userId, courseId, soTien, trangThai, luc.plusDays(1),
                trangThai.equals("PAID") || trangThai.equals("REFUNDED") ? luc : null, luc);
    }

    @Test
    void soLieuBanHangTrenDatabaseThat() throws Exception {
        long an = dangKy("an@example.com", 1);
        long binh = dangKy("binh@example.com", 1);
        long excel = themKhoa("excel", "Excel", 1);
        long word = themKhoa("word", "Word", 2);
        themDon("SX01", an, excel, 500_000, "PAID", 0);
        themDon("SX02", binh, excel, 500_000, "PAID", 40);
        themDon("SX03", an, word, 300_000, "PAID", 2);
        themDon("SX04", binh, word, 300_000, "REFUNDED", 1);
        // Đang chờ nhưng đã quá hạn: phải đếm là hết hạn.
        themDon("SX05", binh, word, 300_000, "PENDING_PAYMENT", 3);
        jdbc.update("INSERT INTO enrollments (user_id, course_id, status, source) VALUES (?, ?, 'ACTIVE', 'ORDER')",
                an, excel);
        jdbc.update("""
                INSERT INTO payments (order_id, method, amount_vnd, reference, confirmed_by, needs_refund, paid_at)
                SELECT id, 'VIETQR', amount_vnd, 'FT3', ?, TRUE, NOW(6) FROM orders WHERE code = 'SX03'""", adminId);
        Cookie admin = dangNhap(ADMIN_EMAIL, ADMIN_MAT_KHAU);

        mockMvc.perform(get("/api/admin/dashboard").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sales.revenueVnd").value(1_300_000))
                .andExpect(jsonPath("$.sales.revenueLast30DaysVnd").value(800_000))
                .andExpect(jsonPath("$.sales.orders.pending").value(0))
                .andExpect(jsonPath("$.sales.orders.paid").value(3))
                .andExpect(jsonPath("$.sales.orders.expired").value(1))
                .andExpect(jsonPath("$.sales.orders.refunded").value(1))
                .andExpect(jsonPath("$.sales.needsRefund").value(1))
                .andExpect(jsonPath("$.sales.activeEnrollments").value(1))
                .andExpect(jsonPath("$.sales.daily", hasSize(14)))
                .andExpect(jsonPath("$.sales.topCourses", hasSize(2)))
                .andExpect(jsonPath("$.sales.topCourses[0].title").value("Excel"))
                .andExpect(jsonPath("$.sales.topCourses[0].orders").value(2))
                .andExpect(jsonPath("$.sales.topCourses[0].revenueVnd").value(1_000_000))
                .andExpect(jsonPath("$.sales.recentOrders", hasSize(5)))
                .andExpect(jsonPath("$.sales.recentOrders[0].code").value("SX05"))
                .andExpect(content().string(not(containsString("@"))));
    }

    @Test
    void khachVaHocSinhKhongXemDuocDashboard() throws Exception {
        dangKy("hs@example.com", 1);
        Cookie hs = dangNhap("hs@example.com", HS_MAT_KHAU);

        mockMvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/dashboard").cookie(hs)).andExpect(status().isForbidden());
    }

    @Test
    void databaseChiCoAdminThiMoiSoDeuBangKhongTruNguoiDungVaKhongCoKhoa() throws Exception {
        Cookie admin = dangNhap(ADMIN_EMAIL, ADMIN_MAT_KHAU);

        mockMvc.perform(get("/api/admin/dashboard").cookie(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.users.total").value(1))
                .andExpect(jsonPath("$.users.newLast7Days").value(0))
                .andExpect(jsonPath("$.lessons.total").value(0))
                .andExpect(jsonPath("$.courses", hasSize(0)))
                .andExpect(jsonPath("$.learning.activeLearners").value(0))
                .andExpect(jsonPath("$.learning.completedLessons").value(0));
    }

    @Test
    void demDungNguoiDungBaiTheoKhoaVaTienDoTrenDatabaseThat() throws Exception {
        long moi = dangKy("moi@example.com", 2);
        long cu = dangKy("cu@example.com", 30);
        long chuaHoc = dangKy("chuahoc@example.com", 40);
        long khoa10 = themKhoa("tin-hoc-10", "Tin học 10", 1);
        long khoa11 = themKhoa("tin-hoc-11", "Tin học 11", 2);
        themKhoa("tin-hoc-12", "Tin học 12", 3);
        long b1 = themBai(khoa10, "b1", "PUBLISHED");
        long b2 = themBai(khoa10, "b2", "PUBLISHED");
        themBai(khoa10, "b3", "DRAFT");
        long b4 = themBai(khoa11, "b4", "PUBLISHED");
        themTienDo(moi, b1, "COMPLETED");
        themTienDo(moi, b2, "COMPLETED");
        themTienDo(cu, b1, "COMPLETED");
        themTienDo(cu, b4, "IN_PROGRESS");
        // Quản trị viên đọc thử bài: không được tính vào số học sinh hay lượt hoàn thành.
        themTienDo(adminId, b1, "COMPLETED");
        Cookie admin = dangNhap(ADMIN_EMAIL, ADMIN_MAT_KHAU);

        mockMvc.perform(get("/api/admin/dashboard").cookie(admin))
                .andExpect(status().isOk())
                // admin (100 ngày trước) + 3 học sinh; chỉ "moi" đăng ký trong 7 ngày qua
                .andExpect(jsonPath("$.users.total").value(4))
                .andExpect(jsonPath("$.users.newLast7Days").value(1))
                .andExpect(jsonPath("$.lessons.total").value(4))
                .andExpect(jsonPath("$.lessons.published").value(3))
                .andExpect(jsonPath("$.lessons.draft").value(1))
                .andExpect(jsonPath("$.courses", hasSize(3)))
                .andExpect(jsonPath("$.courses[0].slug").value("tin-hoc-10"))
                .andExpect(jsonPath("$.courses[0].published").value(2))
                .andExpect(jsonPath("$.courses[0].draft").value(1))
                .andExpect(jsonPath("$.courses[1].slug").value("tin-hoc-11"))
                .andExpect(jsonPath("$.courses[1].published").value(1))
                .andExpect(jsonPath("$.courses[1].draft").value(0))
                .andExpect(jsonPath("$.courses[2].slug").value("tin-hoc-12"))
                .andExpect(jsonPath("$.courses[2].published").value(0))
                .andExpect(jsonPath("$.courses[2].draft").value(0))
                // moi và cu có tiến độ; chuaHoc thì không; admin bị loại
                .andExpect(jsonPath("$.learning.activeLearners").value(2))
                .andExpect(jsonPath("$.learning.completedLessons").value(3))
                .andExpect(content().string(not(containsString("@"))));

        assertThat(chuaHoc).isPositive();
    }
}
