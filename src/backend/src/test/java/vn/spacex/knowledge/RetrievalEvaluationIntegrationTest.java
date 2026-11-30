package vn.spacex.knowledge;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import vn.spacex.access.Reader;
import vn.spacex.support.CourseRows;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

// Đo Hit@3 của truy xuất trên 31 bài mẫu trong seed/: câu hỏi có đoạn của đúng bài trong 3 kết quả đầu hay không.
// Bộ câu hỏi viết từ tên bài trước khi chạy tìm. Số đo in ra và ghi vào docs/TESTING.md.
@SpringBootTest
@Testcontainers
class RetrievalEvaluationIntegrationTest {

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinhDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
    }

    private record CauHoi(String cau, Set<String> bai) {
    }

    private static CauHoi q(String cau, String... bai) {
        return new CauHoi(cau, Set.of(bai));
    }

    private static final List<CauHoi> CAU_HOI = List.of(
            q("Những thiết bị số nào thường gặp quanh ta?", "thiet-bi-so-quanh-em"),
            q("Mạng LAN khác Internet thế nào?", "mang-may-tinh-va-internet-co-ban", "mang-may-tinh-va-internet"),
            q("Làm sao tìm thông tin trên Internet cho hiệu quả?", "tim-kiem-thong-tin-tren-internet"),
            q("Sơ đồ tư duy dùng để làm gì?", "so-do-tu-duy"),
            q("1 KB bằng bao nhiêu byte?", "dung-luong-du-lieu"),
            q("Địa chỉ ô trong bảng tính là gì?", "lam-quen-voi-bang-tinh", "ham-co-ban-trong-bang-tinh"),
            q("Hàm SUM và AVERAGE dùng thế nào?", "ham-co-ban-trong-bang-tinh"),
            q("Sơ đồ khối biểu diễn thuật toán ra sao?", "thuat-toan-va-so-do-khoi"),
            q("Máy tính điện tử đầu tiên ra đời khi nào?", "lich-su-phat-trien-may-tinh"),
            q("Router và switch khác gì nhau?", "thanh-phan-cua-mang-may-tinh"),
            q("Lệnh nếu thì dùng khi nào trong lập trình?", "bien-va-lenh-dieu-kien", "python-re-nhanh-va-vong-lap"),
            q("Vòng lặp for là gì?", "vong-lap-trong-lap-trinh", "python-re-nhanh-va-vong-lap"),
            q("Làm sao nhận ra email lừa đảo?", "ma-doc-va-lua-dao-truc-tuyen"),
            q("Kiểm tra tin giả bằng cách nào?", "nhan-biet-tin-gia-tren-mang"),
            q("Các bước làm một video ngắn", "lam-san-pham-so-video-ngan"),
            q("Học tin học ra làm nghề gì?", "cac-nganh-nghe-trong-linh-vuc-tin-hoc"),
            q("Thông tin khác dữ liệu ở điểm nào?", "thong-tin-va-du-lieu"),
            q("Biến trong Python khai báo thế nào?", "python-bien-nhap-xuat-kieu-du-lieu"),
            q("Bản quyền phần mềm là gì?", "ban-quyen-va-dao-duc-so"),
            q("Hệ điều hành quản lý những gì?", "he-dieu-hanh-lam-gi"),
            q("Đuôi tệp cho biết điều gì?", "tep-va-thu-muc"),
            q("Khóa chính trong cơ sở dữ liệu là gì?", "co-so-du-lieu-la-gi", "sql-co-ban"),
            q("Tìm kiếm nhị phân cần điều kiện gì?", "thuat-toan-tim-kiem-tuan-tu-va-nhi-phan"),
            q("Thẻ HTML dùng để làm gì?", "trang-web-co-ban-voi-html"),
            q("Trí tuệ nhân tạo học từ dữ liệu ra sao?", "tri-tue-nhan-tao-co-ban"),
            q("Có nên công khai số điện thoại trên mạng xã hội?", "bao-ve-thong-tin-ca-nhan"),
            q("Câu lệnh SELECT viết thế nào?", "sql-co-ban"),
            q("Phần mềm được phát triển qua những giai đoạn nào?", "quy-trinh-phat-trien-phan-mem"),
            q("Dữ liệu lớn có đặc điểm gì?", "du-lieu-lon-va-phan-tich-du-lieu"),
            q("Mật khẩu mạnh nên đặt thế nào?", "bao-ve-thong-tin-ca-nhan", "ma-doc-va-lua-dao-truc-tuyen"));

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private KnowledgeIndexer indexer;

    @Autowired
    private KnowledgeSearch search;

    private void napBaiMau() throws IOException {
        Path seed = Path.of("..", "..", "seed");
        JsonNode lessons = new ObjectMapper().readTree(Files.readString(seed.resolve("lessons.json")));
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES ('do@example.com', 'khong-dung', 'Đo', 'ADMIN', 'LOCAL', 1)""");
        long admin = jdbc.queryForObject("SELECT id FROM users WHERE email = 'do@example.com'", Long.class);
        Map<String, Long> courses = new HashMap<>();
        int thuTu = 0;
        for (JsonNode lesson : lessons) {
            String courseSlug = lesson.get("courseSlug").asString();
            long course = courses.computeIfAbsent(courseSlug,
                    slug -> CourseRows.insert(jdbc, slug, slug, null, courses.size()));
            String slug = lesson.get("slug").asString();
            String title = lesson.get("title").asString();
            String content = Files.readString(seed.resolve("lessons").resolve(lesson.get("file").asString()),
                    StandardCharsets.UTF_8);
            jdbc.update("""
                    INSERT INTO lessons (course_id, created_by, slug, title, summary, content_md, status, sort_order)
                    VALUES (?, ?, ?, ?, ?, ?, 'PUBLISHED', ?)""",
                    course, admin, slug, title, lesson.get("summary").asString(), content, ++thuTu);
            indexer.index(jdbc.queryForObject("SELECT id FROM lessons WHERE slug = ?", Long.class, slug), title,
                    content);
        }
    }

    // Cách tìm trước đây: FULLTEXT parser mặc định của MySQL trên (heading, content).
    private List<String> fulltext(String cau) {
        return jdbc.queryForList("""
                SELECT l.slug FROM knowledge_chunks k JOIN lessons l ON l.id = k.lesson_id
                WHERE MATCH(k.heading, k.content) AGAINST (? IN NATURAL LANGUAGE MODE)
                ORDER BY MATCH(k.heading, k.content) AGAINST (? IN NATURAL LANGUAGE MODE) DESC, k.id
                LIMIT 3""", String.class, cau, cau);
    }

    private List<String> moi(String cau) {
        return search.search(cau, new Reader(1, true), 3).stream()
                .map(passage -> passage.path().replaceFirst("#.*$", "").replaceFirst("^/bai/", ""))
                .toList();
    }

    @Test
    void doHit3CuaCachTimCuVaMoi() throws IOException {
        napBaiMau();
        int cu = 0;
        int dung = 0;
        List<String> truot = new ArrayList<>();
        for (CauHoi cauHoi : CAU_HOI) {
            if (fulltext(cauHoi.cau()).stream().anyMatch(cauHoi.bai()::contains)) {
                cu++;
            }
            List<String> ketQua = moi(cauHoi.cau());
            if (ketQua.stream().anyMatch(cauHoi.bai()::contains)) {
                dung++;
            } else {
                truot.add(cauHoi.cau() + " -> " + ketQua);
            }
        }
        System.out.printf("HIT@3 FULLTEXT: %d/%d%n", cu, CAU_HOI.size());
        System.out.printf("HIT@3 BM25: %d/%d%n", dung, CAU_HOI.size());
        truot.forEach(dong -> System.out.println("TRUOT: " + dong));

        assertThat(dung).isGreaterThanOrEqualTo(cu);
        // Ngưỡng chặn tụt chất lượng: ít nhất 80% câu có đúng bài trong 3 kết quả đầu.
        assertThat(dung * 100 / CAU_HOI.size()).isGreaterThanOrEqualTo(80);
    }
}
