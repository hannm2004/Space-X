package vn.spacex.payment;

// Thông báo đã qua kiểm chữ ký. success chỉ nói giao dịch thành công hay không; có đổi trạng thái đơn hay không là việc của
// OrderService, sau khi đối chiếu đơn và số tiền.
public record GatewayNotification(String orderCode, long amountVnd, String transactionNo, boolean success) {
}
