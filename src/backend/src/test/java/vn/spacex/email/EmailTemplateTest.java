package vn.spacex.email;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Khung HTML dùng chung cho thư: hiện đủ thông tin, mọi giá trị động phải được thoát ký tự HTML.
class EmailTemplateTest {

    @Test
    void hienTieuDeSoTienDongChiTietVaNut() {
        String html = EmailTemplate.render("Đơn đã thanh toán", "Có một đơn mới.", "499.000 đ",
                List.of(new EmailTemplate.Row("Mã đơn", "SXABCDEFGH")),
                EmailTemplate.button("Xem đơn", "https://trang.test/", "/quan-tri/don-hang"), "Thư tự động.");

        assertThat(html).startsWith("<!DOCTYPE html>")
                .contains("SPACE-X", "Đơn đã thanh toán", "Có một đơn mới.", "499.000 đ", "Mã đơn", "SXABCDEFGH",
                        "href=\"https://trang.test/quan-tri/don-hang\"", "Xem đơn", "Thư tự động.");
    }

    @Test
    void thoatKyTuHtmlTrongMoiGiaTri() {
        String html = EmailTemplate.render("<t>", "<i>", "<h>",
                List.of(new EmailTemplate.Row("<l>", "<a href=x>&\"")),
                new EmailTemplate.Button("<b>", "https://trang.test/?q=\"<"), "<n>");

        assertThat(html).doesNotContain("<t>", "<i>", "<h>", "<l>", "<a href=x>", "<b>", "<n>", "?q=\"<")
                .contains("&lt;t&gt;", "&lt;a href=x&gt;&amp;&quot;", "?q=&quot;&lt;");
    }

    @Test
    void chuaDatDiaChiTrangThiKhongCoNutVaKhongCoOSoTien() {
        String html = EmailTemplate.render("Tiêu đề", "Mở đầu", null, List.of(),
                EmailTemplate.button("Xem đơn", "  ", "/quan-tri/don-hang"), "Ghi chú");

        assertThat(html).doesNotContain("<a ", "Xem đơn", "null");
    }
}
