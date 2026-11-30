package vn.spacex.order;

// Một đơn kèm tên khóa, cho người mua. Do truy vấn của CourseOrderRepository tạo.
public record OrderView(CourseOrder order, String courseSlug, String courseTitle) {
}
