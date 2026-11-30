package vn.spacex.agent;

// Thẻ khóa học dưới câu trả lời. Máy chủ dựng từ database, mô hình không viết được vào đây nên giá luôn là giá thật.
public record CourseCard(String slug, String title, String path, String accessType, long tuitionVnd) {
}
