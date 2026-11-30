package vn.spacex.order;

// Doanh thu của một khóa, tính trên đơn đang ở trạng thái đã thanh toán.
public record CourseSales(Long courseId, String title, long orders, long revenueVnd) {
}
