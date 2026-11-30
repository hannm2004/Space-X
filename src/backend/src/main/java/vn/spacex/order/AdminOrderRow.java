package vn.spacex.order;

// Một đơn kèm người mua và tên khóa, chỉ dùng cho Admin. Do truy vấn của CourseOrderRepository tạo.
public record AdminOrderRow(CourseOrder order, String userEmail, String userDisplayName, String courseTitle) {
}
