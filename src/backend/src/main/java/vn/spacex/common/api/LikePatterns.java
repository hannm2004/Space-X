package vn.spacex.common.api;

public final class LikePatterns {

    private LikePatterns() {
    }

    // Mẫu LIKE "chứa từ khóa". null nghĩa là không lọc. Thoát \ % _ để từ khóa người gõ chỉ là chữ thường,
    // không phải ký tự đại diện; truy vấn dùng mẫu này phải ghi escape '\'.
    public static String contains(String q) {
        if (q == null || q.isBlank()) {
            return null;
        }
        String escaped = q.trim().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
