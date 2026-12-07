package vn.spacex.order;

// Đơn vừa chuyển sang PAID. Chỉ mang mã đơn, người mua và khóa: người nghe tự đọc thêm những gì cần, nên địa chỉ email
// không đi qua sự kiện.
public record OrderPaidEvent(String orderCode, long userId, long courseId) {
}
