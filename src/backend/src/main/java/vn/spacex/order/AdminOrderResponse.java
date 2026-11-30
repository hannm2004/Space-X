package vn.spacex.order;

import java.time.Instant;

// Đơn như Admin thấy: có email và tên người mua (dữ liệu cá nhân, chỉ chủ đơn và Admin được xem).
public record AdminOrderResponse(Long id, String code, OrderStatus status, long amountVnd, Long courseId,
                                 String courseTitle, String userEmail, String userDisplayName, Instant createdAt,
                                 Instant expiresAt, Instant paidAt, boolean needsRefund) {

    static AdminOrderResponse of(AdminOrderRow row, boolean needsRefund) {
        CourseOrder order = row.order();
        return new AdminOrderResponse(order.getId(), order.getCode(), order.getStatus(), order.getAmountVnd(),
                order.getCourseId(), row.courseTitle(), row.userEmail(), row.userDisplayName(),
                OrderTimes.toInstant(order.getCreatedAt()), OrderTimes.toInstant(order.getExpiresAt()),
                OrderTimes.toInstant(order.getPaidAt()),
                // Đơn đã hoàn tiền thì không còn gì phải hoàn.
                needsRefund && order.getStatus() != OrderStatus.REFUNDED);
    }
}
