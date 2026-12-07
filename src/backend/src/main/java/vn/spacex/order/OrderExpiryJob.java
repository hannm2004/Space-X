package vn.spacex.order;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;

// Hết hạn đơn chờ thanh toán theo định kỳ, ngoài việc đã kiểm khi đọc đơn: đơn không ai mở vẫn chuyển EXPIRED và số liệu
// bảng tổng quan không phụ thuộc người vào xem. Câu UPDATE nằm trong repository và chỉ đụng đơn PENDING_PAYMENT quá hạn,
// nên chạy lặp hay chạy cùng lúc với lần đọc đơn đều vô hại. Tiền về sau khi đơn hết hạn vẫn cấp quyền (luồng xác nhận
// chấp nhận cả đơn EXPIRED), nên tác vụ này không làm mất quyền lợi của ai.
@Component
public class OrderExpiryJob {

    private final CourseOrderRepository orderRepository;
    private final Clock clock;

    public OrderExpiryJob(CourseOrderRepository orderRepository, Clock clock) {
        this.orderRepository = orderRepository;
        this.clock = clock;
    }

    // Chu kỳ đặt qua biến môi trường được; chờ 1 phút đầu để không chạy lúc ứng dụng đang khởi động.
    @Scheduled(fixedDelayString = "${app.orders.expire-every:PT5M}", initialDelayString = "${app.orders.expire-initial-delay:PT1M}")
    public void expireOverdueOrders() {
        orderRepository.expirePending(OrderTimes.now(clock));
    }
}
