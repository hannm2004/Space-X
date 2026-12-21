package vn.spacex.email;

import org.springframework.web.util.HtmlUtils;

import java.util.List;

// Khung HTML dùng chung cho thư. Trình đọc thư (Gmail, Outlook) bỏ CSS rời và không hỗ trợ flexbox, nên bố cục dùng table và
// style nội tuyến; không tải ảnh ngoài. Mọi giá trị truyền vào đều được thoát ký tự HTML ở đây, nơi gọi không tự ghép thẻ.
public final class EmailTemplate {

    public record Row(String label, String value) {
    }

    public record Button(String label, String url) {
    }

    private EmailTemplate() {
    }

    // Không có địa chỉ công khai của trang (APP_BASE_URL) thì thư không có nút, thay vì mang liên kết hỏng.
    public static Button button(String label, String baseUrl, String path) {
        if (baseUrl == null || baseUrl.isBlank()) {
            return null;
        }
        return new Button(label, baseUrl.strip().replaceAll("/+$", "") + path);
    }

    // highlight (con số nổi bật) và button được phép null.
    public static String render(String title, String intro, String highlight, List<Row> rows, Button button, String note) {
        StringBuilder details = new StringBuilder();
        for (Row row : rows) {
            details.append("""
                    <tr>
                    <td style="padding:12px 16px 12px 0;border-top:1px solid #dce4f0;color:#475972;font-size:14px;">%s</td>
                    <td align="right" style="padding:12px 0;border-top:1px solid #dce4f0;font-size:14px;font-weight:bold;">%s</td>
                    </tr>
                    """.formatted(escape(row.label()), escape(row.value())));
        }
        String big = highlight == null ? "" : """
                <p style="margin:0 0 20px;font-size:32px;line-height:40px;font-weight:bold;color:#1d5bd1;">%s</p>
                """.formatted(escape(highlight));
        String action = button == null ? "" : """
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:24px;"><tr>
                <td style="background:#1d5bd1;border-radius:8px;">
                <a href="%s" style="display:inline-block;padding:12px 24px;color:#ffffff;font-size:15px;font-weight:bold;\
                text-decoration:none;">%s</a>
                </td></tr></table>
                """.formatted(escape(button.url()), escape(button.label()));

        return """
                <!DOCTYPE html>
                <html lang="vi">
                <head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>%1$s</title>
                </head>
                <body style="margin:0;padding:0;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f1b2d;">
                <div style="display:none;max-height:0;overflow:hidden;">%2$s</div>
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background:#f5f7fb;">
                <tr><td align="center" style="padding:24px 12px;">
                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width:560px;\
                background:#ffffff;border:1px solid #dce4f0;border-radius:12px;">
                <tr><td style="background:#0b2559;border-radius:12px 12px 0 0;padding:20px 28px;">
                <div style="color:#ffffff;font-size:20px;font-weight:bold;letter-spacing:1px;">SPACE-X</div>
                <div style="color:#d3e0f7;font-size:13px;">Trung tâm Tin học</div>
                </td></tr>
                <tr><td style="padding:28px;">
                <h1 style="margin:0 0 12px;font-size:20px;line-height:28px;">%1$s</h1>
                <p style="margin:0 0 20px;font-size:15px;line-height:24px;">%2$s</p>
                %3$s<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
                %4$s</table>
                %5$s</td></tr>
                <tr><td style="padding:16px 28px;background:#e9eff8;border-radius:0 0 12px 12px;color:#475972;\
                font-size:12px;line-height:18px;">%6$s</td></tr>
                </table>
                </td></tr>
                </table>
                </body>
                </html>
                """.formatted(escape(title), escape(intro), big, details, action, escape(note));
    }

    // Với UTF-8 chỉ các ký tự có nghĩa trong HTML bị đổi, chữ tiếng Việt giữ nguyên.
    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value, "UTF-8");
    }
}
