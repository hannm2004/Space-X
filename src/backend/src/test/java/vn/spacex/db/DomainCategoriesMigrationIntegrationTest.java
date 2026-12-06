package vn.spacex.db;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// V9 sửa dữ liệu đang chạy trên production (nhóm "Khóa cho thiếu niên" của 7 khóa Tin học cũ): dừng ở V8, nạp khóa
// kiểu cũ, rồi chạy các migration còn lại, đúng con đường mà bản chạy thật sẽ đi (D42 mục 8, D45).
@Testcontainers
class DomainCategoriesMigrationIntegrationTest {

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    private Connection connection;

    @BeforeAll
    static void nangCapTuV8CoSanKhoaCu() throws SQLException {
        Flyway.configure()
                .dataSource(mysql.getJdbcUrl(), mysql.getUsername(), mysql.getPassword())
                .target("8")
                .load()
                .migrate();
        try (Connection c = DriverManager.getConnection(mysql.getJdbcUrl(), mysql.getUsername(), mysql.getPassword());
             Statement st = c.createStatement()) {
            st.executeUpdate("""
                    INSERT INTO courses (id, category_id, code, slug, title, status)
                    SELECT n.id, g.id, n.code, n.slug, n.slug, 'PUBLISHED'
                    FROM categories g
                    JOIN (SELECT 1 AS id, 'K1' AS code, 'tin-hoc-6' AS slug
                          UNION ALL SELECT 2, 'K2', 'tin-hoc-7') n
                    WHERE g.slug = 'khoa-cho-thieu-nien'""");
        }
        Flyway.configure()
                .dataSource(mysql.getJdbcUrl(), mysql.getUsername(), mysql.getPassword())
                .load()
                .migrate();
    }

    @BeforeEach
    void moKetNoi() throws SQLException {
        connection = DriverManager.getConnection(mysql.getJdbcUrl(), mysql.getUsername(), mysql.getPassword());
        connection.setAutoCommit(false);
    }

    @AfterEach
    void dongKetNoi() throws SQLException {
        connection.rollback();
        connection.close();
    }

    @Test
    void coDungChinLinhVucCuaD42TheoThuTu() throws SQLException {
        assertThat(cot("SELECT CONCAT(slug, '|', name) FROM categories ORDER BY sort_order, id"))
                .containsExactly(
                        "tin-hoc-van-phong|Tin học văn phòng",
                        "lap-trinh|Lập trình",
                        "thiet-ke-web|Thiết kế web",
                        "do-hoa-da-phuong-tien|Đồ họa đa phương tiện",
                        "phan-tich-du-lieu|Phân tích dữ liệu",
                        "tri-tue-nhan-tao-ung-dung|Trí tuệ nhân tạo ứng dụng",
                        "mang-may-tinh-va-he-thong|Mạng máy tính và hệ thống",
                        "kiem-thu-phan-mem|Kiểm thử phần mềm",
                        "tin-hoc-pho-thong|Tin học phổ thông");
    }

    @Test
    void khoaTinHocCuChuyenSangTinHocPhoThongVaNhomCuBiBo() throws SQLException {
        assertThat(cot("""
                SELECT CONCAT(c.slug, '|', g.slug) FROM courses c JOIN categories g ON g.id = c.category_id
                ORDER BY c.id"""))
                .containsExactly("tin-hoc-6|tin-hoc-pho-thong", "tin-hoc-7|tin-hoc-pho-thong");
        assertThat(cot("SELECT slug FROM categories WHERE slug = 'khoa-cho-thieu-nien'")).isEmpty();
    }

    // Khóa tạo mới không chọn nhóm vào nhóm đứng đầu (D44), nên nhóm đứng đầu phải là một lĩnh vực thật.
    @Test
    void nhomDungDauLaTinHocVanPhong() throws SQLException {
        assertThat(cot("SELECT slug FROM categories ORDER BY sort_order, id LIMIT 1"))
                .containsExactly("tin-hoc-van-phong");
    }

    private List<String> cot(String sql) throws SQLException {
        List<String> rows = new ArrayList<>();
        try (Statement st = connection.createStatement(); ResultSet rs = st.executeQuery(sql)) {
            while (rs.next()) {
                rows.add(rs.getString(1));
            }
        }
        return rows;
    }
}
