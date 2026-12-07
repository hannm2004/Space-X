package vn.spacex.course;

import org.springframework.data.domain.Sort;

// Bộ lọc của danh sách khóa công khai. Trường null hoặc khoảng ANY nghĩa là không lọc theo trường đó.
public record CourseFilter(String categorySlug, CourseLevel level, NumberRange hours, NumberRange tuition, Sort sort,
                           boolean freeOnly) {

    private static final Sort DISPLAY_ORDER = Sort.by("sortOrder", "id");

    // Mốc "Miễn phí" của ô lọc học phí. Không dùng khoảng "0-0": khóa trả phí chưa có học phí cũng có học phí 0 (L2).
    private static final String FREE_PRICE = "mien-phi";

    // Mọi khóa đã đăng theo thứ tự hiển thị, tùy chọn lọc theo trình độ (công cụ tìm khóa của chatbot).
    public static CourseFilter browse(CourseLevel level) {
        return of(null, level, null, null, null);
    }

    static CourseFilter of(String category, CourseLevel level, String duration, String price, String sort) {
        String slug = category == null || category.isBlank() ? null : category.trim();
        boolean freeOnly = price != null && FREE_PRICE.equals(price.trim());
        NumberRange tuition = freeOnly ? NumberRange.ANY : NumberRange.parse(price);
        return new CourseFilter(slug, level, NumberRange.parse(duration), tuition, sortOf(sort), freeOnly);
    }

    // Chỉ nhận các giá trị liệt kê ở đây: tên cột không bao giờ lấy thẳng từ trình duyệt.
    private static Sort sortOf(String sort) {
        if (sort == null || sort.isBlank()) {
            return DISPLAY_ORDER;
        }
        return switch (sort) {
            case "price_asc" -> Sort.by(Sort.Order.asc("tuitionVnd")).and(DISPLAY_ORDER);
            case "price_desc" -> Sort.by(Sort.Order.desc("tuitionVnd")).and(DISPLAY_ORDER);
            default -> throw new InvalidCourseFilterException();
        };
    }
}
