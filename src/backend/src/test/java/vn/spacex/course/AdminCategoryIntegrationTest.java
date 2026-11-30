package vn.spacex.course;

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

import java.util.List;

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

// Admin quản lý nhóm chương trình (lĩnh vực), trên MySQL 8.4 thật.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class AdminCategoryIntegrationTest {

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinhDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
    }

    private static final String MOI = "{\"slug\":\"lap-trinh\",\"name\":\"Lập trình\",\"sortOrder\":2}";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private long macDinh;

    @BeforeEach
    void dungDuLieu() {
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM courses");
        jdbc.update("DELETE FROM categories WHERE slug <> 'khoa-cho-thieu-nien'");
        jdbc.update("UPDATE categories SET sort_order = 0");
        macDinh = jdbc.queryForObject("SELECT id FROM categories", Long.class);
    }

    private static RequestPostProcessor quanTri() {
        return user(new AppUserDetails(1L, "quantri@example.com", null, "Quản trị", Role.ADMIN, true));
    }

    private ResultActions gui(MockHttpServletRequestBuilder yeuCau, String than) throws Exception {
        return mockMvc.perform(yeuCau.with(quanTri()).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(than));
    }

    private long idNhom(String slug) {
        return jdbc.queryForObject("SELECT id FROM categories WHERE slug = ?", Long.class, slug);
    }

    @Test
    void danhSachTheoThuTuKemSoKhoaCuaTungNhom() throws Exception {
        CourseRows.insert(jdbc, "excel", "Excel", null, 1);
        CourseRows.insert(jdbc, "word", "Word", null, 2);
        gui(post("/api/admin/categories"), MOI).andExpect(status().isCreated());

        mockMvc.perform(get("/api/admin/categories").with(quanTri()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].id").value(macDinh))
                .andExpect(jsonPath("$[0].courseCount").value(2))
                .andExpect(jsonPath("$[1].slug").value("lap-trinh"))
                .andExpect(jsonPath("$[1].name").value("Lập trình"))
                .andExpect(jsonPath("$[1].sortOrder").value(2))
                .andExpect(jsonPath("$[1].courseCount").value(0));
    }

    @Test
    void themSuaXoaVaDanhSachCongKhaiThayNgay() throws Exception {
        gui(post("/api/admin/categories"), "{\"slug\":\" lap-trinh \",\"name\":\" Lập trình \",\"sortOrder\":2}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("lap-trinh"))
                .andExpect(jsonPath("$.name").value("Lập trình"));
        long id = idNhom("lap-trinh");

        gui(put("/api/admin/categories/" + id), "{\"slug\":\"lap-trinh\",\"name\":\"Lập trình web\",\"sortOrder\":5}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Lập trình web"));
        mockMvc.perform(get("/api/categories")).andExpect(jsonPath("$[1].name").value("Lập trình web"));

        gui(delete("/api/admin/categories/" + id), "").andExpect(status().isNoContent());
        mockMvc.perform(get("/api/categories")).andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void slugTrungTra409() throws Exception {
        gui(post("/api/admin/categories"), MOI).andExpect(status().isCreated());

        gui(post("/api/admin/categories"), MOI).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Slug nhóm đã tồn tại"));
        gui(put("/api/admin/categories/" + macDinh), MOI).andExpect(status().isConflict());
    }

    @Test
    void nhomConKhoaKhongXoaDuocVaIdKhongCoThi404() throws Exception {
        CourseRows.insert(jdbc, "excel", "Excel", null, 1);

        gui(delete("/api/admin/categories/" + macDinh), "").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Không xóa được nhóm còn khóa học"));
        gui(delete("/api/admin/categories/999999"), "").andExpect(status().isNotFound());
        gui(put("/api/admin/categories/999999"), MOI).andExpect(status().isNotFound());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM categories", Integer.class)).isEqualTo(1);
    }

    @Test
    void duLieuSaiTra400() throws Exception {
        for (String than : List.of(
                "{}",
                "{\"slug\":\"Có Dấu\",\"name\":\"x\",\"sortOrder\":1}",
                "{\"slug\":\"x\",\"name\":\"  \",\"sortOrder\":1}",
                "{\"slug\":\"x\",\"name\":\"" + "a".repeat(151) + "\",\"sortOrder\":1}",
                "{\"slug\":\"x\",\"name\":\"x\",\"sortOrder\":-1}",
                "{\"slug\":\"x\",\"name\":\"x\"}")) {
            gui(post("/api/admin/categories"), than).andExpect(status().isBadRequest());
        }
    }

    @Test
    void chiAdminVaCanCsrf() throws Exception {
        RequestPostProcessor hocVien = user(new AppUserDetails(2L, "an@example.com", null, "An", Role.LEARNER, true));

        mockMvc.perform(get("/api/admin/categories")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/categories").with(hocVien)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/categories").with(hocVien).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(MOI)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/categories").with(quanTri())
                .contentType(MediaType.APPLICATION_JSON).content(MOI)).andExpect(status().isForbidden());

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM categories", Integer.class)).isEqualTo(1);
    }
}
