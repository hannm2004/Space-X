package vn.spacex.order;

import jakarta.validation.constraints.NotNull;

// Chỉ nhận khóa muốn mua. Giá, người mua và trạng thái do server quyết định; trường thừa bị bỏ qua.
public record CreateOrderRequest(@NotNull(message = "Chưa chọn khóa học") Long courseId) {
}
