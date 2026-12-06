package vn.spacex.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.mockito.Mockito.verify;

// Tác vụ định kỳ chỉ gọi đúng một câu UPDATE với "bây giờ" theo UTC lấy từ Clock (không dùng giờ máy), nên test bằng
// đồng hồ giả: không đợi, không cần database.
@ExtendWith(MockitoExtension.class)
class OrderExpiryJobTest {

    // 08:00 UTC; đồng hồ đặt múi giờ Việt Nam để chắc rằng mốc hết hạn là giờ UTC.
    private static final Instant BAY_GIO = Instant.parse("2026-12-06T08:00:00Z");

    @Mock
    private CourseOrderRepository orderRepository;

    @Test
    void moiLanChayDanhDauHetHanCacDonQuaHanTheoGioUtcCuaDongHo() {
        Clock dongHo = Clock.fixed(BAY_GIO, ZoneId.of("Asia/Ho_Chi_Minh"));
        OrderExpiryJob job = new OrderExpiryJob(orderRepository, dongHo);

        job.expireOverdueOrders();

        verify(orderRepository).expirePending(LocalDateTime.of(2026, 12, 6, 8, 0));
    }
}
