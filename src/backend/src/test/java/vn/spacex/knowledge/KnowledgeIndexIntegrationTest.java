package vn.spacex.knowledge;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.support.CourseRows;
import vn.spacex.user.Role;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Chỉ mục tri thức đi theo bài học: tạo, sửa, xóa qua API Admin, dựng lại toàn bộ và dựng bù khi khởi động.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class KnowledgeIndexIntegrationTest {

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

    @Autowired
    private KnowledgeBackfill backfill;

    private long admin;
    private long khoa;

    @BeforeEach
    void dungDuLieu() {
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments", "lesson_progress",
                "knowledge_chunks", "lessons", "courses", "users")) {
            jdbc.update("DELETE FROM " + bang);
        }
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES ('quantri@example.com', 'khong-dung', 'Quản trị', 'ADMIN', 'LOCAL', 1)""");
        admin = jdbc.queryForObject("SELECT id FROM users", Long.class);
        khoa = CourseRows.insert(jdbc, "mang", "Mạng", null, 1);
    }

    private RequestPostProcessor quanTri(Role vaiTro) {
        return user(new AppUserDetails(admin, "quantri@example.com", null, "Quản trị", vaiTro, true));
    }

    private String than(String noiDung) {
        return "{\"courseId\":" + khoa + ",\"slug\":\"mang-lan\",\"title\":\"Mạng LAN\",\"summary\":\"\","
                + "\"contentMd\":\"" + noiDung + "\",\"sortOrder\":1}";
    }

    private long taoBai(String noiDung) throws Exception {
        String ketQua = mockMvc.perform(post("/api/admin/lessons").with(quanTri(Role.ADMIN)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(than(noiDung)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
        return ((Number) JsonPath.read(ketQua, "$.id")).longValue();
    }

    private List<String> cacDoan() {
        return jdbc.queryForList(
                "SELECT CONCAT(chunk_index, '|', heading, '|', content) FROM knowledge_chunks ORDER BY lesson_id, chunk_index",
                String.class);
    }

    @Test
    void taoSuaVaXoaBaiCapNhatChiMuc() throws Exception {
        long bai = taoBai("Mở đầu\\n\\n## Phạm vi\\nNhỏ");
        assertThat(cacDoan()).containsExactly("0|Mạng LAN|Mở đầu", "1|Phạm vi|Nhỏ");

        mockMvc.perform(put("/api/admin/lessons/" + bai).with(quanTri(Role.ADMIN)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(than("## Mới\\nNội dung mới")))
                .andExpect(status().isOk());
        assertThat(cacDoan()).containsExactly("0|Mới|Nội dung mới");

        mockMvc.perform(delete("/api/admin/lessons/" + bai).with(quanTri(Role.ADMIN)).with(csrf()))
                .andExpect(status().isNoContent());
        assertThat(cacDoan()).isEmpty();
    }

    private void themBaiKhongQuaApi(String slug, String noiDung) {
        jdbc.update("""
                INSERT INTO lessons (course_id, created_by, slug, title, summary, content_md, status, sort_order)
                VALUES (?, ?, ?, 'Bài cũ', 'tom tat', ?, 'PUBLISHED', 1)""", khoa, admin, slug, noiDung);
    }

    // Bài có sẵn trong database trước khi có chỉ mục (31 bài trên bản thật).
    @Test
    void khoiDongDungBuChoBaiChuaCoDoanMaKhongDungDenBaiDaCo() throws Exception {
        taoBai("Đã có");
        jdbc.update("UPDATE knowledge_chunks SET content = 'giữ nguyên'");
        themBaiKhongQuaApi("bai-cu", "## Cũ\nNội dung cũ");

        backfill.run(new DefaultApplicationArguments());
        backfill.run(new DefaultApplicationArguments());

        assertThat(cacDoan()).containsExactly("0|Mạng LAN|giữ nguyên", "0|Cũ|Nội dung cũ");
    }

    @Test
    void adminDungLaiToanBoChiMuc() throws Exception {
        taoBai("Đúng");
        jdbc.update("UPDATE knowledge_chunks SET content = 'sai'");
        themBaiKhongQuaApi("bai-cu", "Nội dung cũ");

        mockMvc.perform(post("/api/admin/knowledge/reindex").with(quanTri(Role.ADMIN)).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lessons").value(2))
                .andExpect(jsonPath("$.chunks").value(2));

        assertThat(cacDoan()).containsExactly("0|Mạng LAN|Đúng", "0|Bài cũ|Nội dung cũ");
    }

    @Test
    void chiAdminDungLaiChiMuc() throws Exception {
        mockMvc.perform(post("/api/admin/knowledge/reindex").with(csrf())).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/knowledge/reindex").with(quanTri(Role.LEARNER)).with(csrf()))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/knowledge/reindex").with(quanTri(Role.ADMIN)))
                .andExpect(status().isForbidden());
    }
}
