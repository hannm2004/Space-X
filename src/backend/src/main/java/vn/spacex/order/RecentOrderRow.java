package vn.spacex.order;

import java.time.LocalDateTime;

// Đơn mới nhất cho trang tổng quan: không kèm thông tin người mua.
public record RecentOrderRow(String code, String courseTitle, long amountVnd, OrderStatus status,
                             LocalDateTime createdAt) {
}
