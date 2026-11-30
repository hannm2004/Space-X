package vn.spacex.order;

import java.time.LocalDateTime;

// Thời điểm trả (giờ UTC) và số tiền của một đơn đã thanh toán, cho số liệu doanh thu.
public record PaidOrderRow(LocalDateTime paidAt, long amountVnd) {
}
