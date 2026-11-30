package vn.spacex.knowledge;

// Một đoạn có thể đưa cho mô hình: từ bài học hoặc trang thông tin. key phân biệt nguồn trích dẫn, path là đường dẫn
// trong ứng dụng.
public record Passage(String key, String title, String content, String path) {
}
