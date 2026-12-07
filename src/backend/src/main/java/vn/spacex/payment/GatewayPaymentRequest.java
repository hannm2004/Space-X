package vn.spacex.payment;

import java.time.Instant;

// amountVnd lấy từ đơn đã chốt ở server, không bao giờ từ trình duyệt.
public record GatewayPaymentRequest(String orderCode, long amountVnd, String ipAddress, Instant now,
                                    String orderInfo) {
}
