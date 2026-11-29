package vn.spacex.site;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;

// Các trang thông tin nằm trong resources/site, danh sách cố định ở đây: slug từ trình duyệt không bao giờ trở thành
// tên tệp. Trang web hiển thị và chatbot tìm trên cùng một nội dung nên hai nơi không lệch nhau.
@Component
public class SitePages {

    // Trang này do giao diện dựng nên không có id theo tiêu đề của bản tóm tắt.
    public static final String POLICY_SLUG = "chinh-sach";

    private final List<SitePage> pages = List.of(
            load("huong-dan-thanh-toan", "Hướng dẫn thanh toán", "/huong-dan-thanh-toan"),
            load("lien-he", "Liên hệ", "/lien-he"),
            // Bản tóm tắt để chatbot trả lời; trang đầy đủ do giao diện dựng.
            load(POLICY_SLUG, "Chính sách và điều khoản", "/chinh-sach-bao-mat"));

    public List<SitePage> all() {
        return pages;
    }

    public Optional<SitePage> find(String slug) {
        return pages.stream().filter(page -> page.slug().equals(slug)).findFirst();
    }

    private static SitePage load(String slug, String title, String path) {
        try (var stream = new ClassPathResource("site/" + slug + ".md").getInputStream()) {
            String content = new String(stream.readAllBytes(), StandardCharsets.UTF_8).replace("\r\n", "\n").strip();
            return new SitePage(slug, title, path, content);
        } catch (IOException e) {
            // Thiếu tệp là lỗi đóng gói: ứng dụng không nên khởi động.
            throw new UncheckedIOException(e);
        }
    }
}
