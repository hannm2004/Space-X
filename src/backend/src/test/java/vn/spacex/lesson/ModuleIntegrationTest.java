package vn.spacex.lesson;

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

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Module bài học trên MySQL 8.4 thật: khóa ngoại ON DELETE SET NULL, kiểm module cùng khóa và đề cương công khai.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class ModuleIntegrationTest {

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

    private long adminId;
    private long khoaA;
    private long khoaB;

    @BeforeEach
    void dungDuLieu() {
        jdbc.update("DELETE FROM knowledge_chunks");
        jdbc.update("DELETE FROM lesson_images");
        jdbc.update("DELETE FROM lesson_progress");
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM course_modules");
        jdbc.update("DELETE FROM courses");
        // Tự tạo Admin: không dựa vào tài khoản khởi tạo từ ADMIN_EMAIL (chỉ máy có tệp .env mới có, CI thì không).
        jdbc.update("DELETE FROM users");
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES ('quantri@example.com', 'khong-dung-de-dang-nhap', 'Quản trị', 'ADMIN', 'LOCAL', 1)""");
        adminId = jdbc.queryForObject("SELECT id FROM users WHERE email = 'quantri@example.com'", Long.class);
        khoaA = CourseRows.insert(jdbc, "khoa-a", "Khóa A", null, 1);
        khoaB = CourseRows.insert(jdbc, "khoa-b", "Khóa B", null, 2);
    }

    private RequestPostProcessor quanTri() {
        return user(new AppUserDetails(adminId, "quantri@example.com", null, "Quản trị", Role.ADMIN, true));
    }

    private ResultActions gui(MockHttpServletRequestBuilder yeuCau, String than) throws Exception {
        return mockMvc.perform(yeuCau.with(quanTri()).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(than));
    }

    private long taoModule(long khoaId, String ten, int thuTu) throws Exception {
        gui(post("/api/admin/courses/" + khoaId + "/modules"),
                "{\"title\":\"%s\",\"contentMd\":\"Mô tả\",\"sortOrder\":%d}".formatted(ten, thuTu))
                .andExpect(status().isCreated());
        return jdbc.queryForObject("SELECT id FROM course_modules WHERE course_id = ? AND title = ?", Long.class,
                khoaId, ten);
    }

    private String bodyBai(long khoaId, String slug, Long moduleId) {
        return """
                {"courseId":%d,"slug":"%s","title":"Bài %s","summary":null,"contentMd":"# Nội dung","sortOrder":1%s}"""
                .formatted(khoaId, slug, slug, moduleId == null ? "" : ",\"moduleId\":" + moduleId);
    }

    private long idBai(String slug) {
        return jdbc.queryForObject("SELECT id FROM lessons WHERE slug = ?", Long.class, slug);
    }

    @Test
    void taoBaiTrongModuleThiDanhSachCongKhaiCoModuleIdVaModuleChiCoTenVaThuTu() throws Exception {
        long sau = taoModule(khoaA, "Nâng cao", 2);
        long truoc = taoModule(khoaA, "Làm quen", 1);
        gui(post("/api/admin/lessons"), bodyBai(khoaA, "bai-1", truoc)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.moduleId").value(truoc));
        jdbc.update("UPDATE lessons SET status = 'PUBLISHED'");

        mockMvc.perform(get("/api/courses/khoa-a/lessons"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].moduleId").value(truoc));
        mockMvc.perform(get("/api/courses/khoa-a/modules"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value(truoc))
                .andExpect(jsonPath("$[1].id").value(sau))
                .andExpect(jsonPath("$[0].*", hasSize(3)))
                .andExpect(jsonPath("$[0].contentMd").doesNotExist());
    }

    @Test
    void xoaModuleChiBoGanBaiChuaXoaBai() throws Exception {
        long module = taoModule(khoaA, "Làm quen", 1);
        gui(post("/api/admin/lessons"), bodyBai(khoaA, "bai-1", module)).andExpect(status().isCreated());

        mockMvc.perform(delete("/api/admin/modules/" + module).with(quanTri()).with(csrf()))
                .andExpect(status().isNoContent());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM lessons WHERE slug = 'bai-1'", Long.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT module_id FROM lessons WHERE slug = 'bai-1'", Long.class)).isNull();
    }

    @Test
    void khongGanBaiVaoModuleCuaKhoaKhacVaKhongGhiGi() throws Exception {
        long moduleCuaB = taoModule(khoaB, "Của B", 1);

        gui(post("/api/admin/lessons"), bodyBai(khoaA, "bai-1", moduleCuaB)).andExpect(status().isNotFound());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM lessons", Long.class)).isZero();
    }

    @Test
    void suaBaiKhongGuiModuleIdThiBoGanModule() throws Exception {
        long module = taoModule(khoaA, "Làm quen", 1);
        gui(post("/api/admin/lessons"), bodyBai(khoaA, "bai-1", module)).andExpect(status().isCreated());
        long bai = idBai("bai-1");

        gui(put("/api/admin/lessons/" + bai), bodyBai(khoaA, "bai-1", null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.moduleId").doesNotExist());

        assertThat(jdbc.queryForObject("SELECT module_id FROM lessons WHERE id = ?", Long.class, bai)).isNull();
    }

    @Test
    void khoaChuaDangThiModuleKhongCongKhai() throws Exception {
        taoModule(khoaA, "Làm quen", 1);
        jdbc.update("UPDATE courses SET status = 'DRAFT' WHERE id = ?", khoaA);

        mockMvc.perform(get("/api/courses/khoa-a/modules")).andExpect(status().isNotFound());
    }

    @Test
    void hocVienKhongQuanLyDuocModule() throws Exception {
        RequestPostProcessor hocVien = user(new AppUserDetails(99L, "hv@example.com", null, "HV", Role.LEARNER, true));

        mockMvc.perform(post("/api/admin/courses/" + khoaA + "/modules").with(hocVien).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"x\",\"sortOrder\":1}"))
                .andExpect(status().isForbidden());
    }
}
