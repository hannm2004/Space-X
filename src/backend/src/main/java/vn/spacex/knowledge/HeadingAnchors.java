package vn.spacex.knowledge;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

// Id của một tiêu đề trên trang web, cùng quy tắc với headingId.ts ở giao diện để liên kết trích dẫn nhảy đúng mục.
// Hai tiêu đề trùng chữ trong một trang thì liên kết tới mục đầu tiên.
public final class HeadingAnchors {

    // Tiêu đề viết bằng Markdown; trên trang chỉ còn chữ của liên kết, không còn đường dẫn.
    private static final Pattern LINK = Pattern.compile("!?\\[([^\\]]*)]\\([^)]*\\)");

    private HeadingAnchors() {
    }

    public static String of(String heading) {
        String slug = plain(LINK.matcher(heading).replaceAll("$1"))
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return slug.isEmpty() ? "muc" : "muc-" + slug;
    }

    // Chữ thường, bỏ dấu tiếng Việt.
    static String plain(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replace('đ', 'd');
    }
}
