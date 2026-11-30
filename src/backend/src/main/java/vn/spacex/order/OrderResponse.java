package vn.spacex.order;

import vn.spacex.payment.TransferInstructions;

import java.time.Instant;

// Đơn như người mua thấy. transfer chỉ có khi đơn đang chờ thanh toán.
public record OrderResponse(String code, OrderStatus status, long amountVnd, Long courseId, String courseSlug,
                            String courseTitle, Instant createdAt, Instant expiresAt, Instant paidAt,
                            TransferInstructions transfer) {

    static OrderResponse of(CourseOrder order, String courseSlug, String courseTitle,
                            TransferInstructions transfer) {
        return new OrderResponse(order.getCode(), order.getStatus(), order.getAmountVnd(), order.getCourseId(),
                courseSlug, courseTitle, OrderTimes.toInstant(order.getCreatedAt()),
                OrderTimes.toInstant(order.getExpiresAt()), OrderTimes.toInstant(order.getPaidAt()), transfer);
    }
}
