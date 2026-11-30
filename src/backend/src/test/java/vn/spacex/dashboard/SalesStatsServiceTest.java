package vn.spacex.dashboard;

import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.enrollment.EnrollmentStatus;
import vn.spacex.order.CourseOrderRepository;
import vn.spacex.order.OrderStatus;
import vn.spacex.order.PaidOrderRow;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Doanh thu theo ngày tính theo giờ Việt Nam; thời điểm trong database là giờ UTC.
class SalesStatsServiceTest {

    // 2026-11-29 10:00 giờ Việt Nam.
    private static final Clock DONG_HO =
            Clock.fixed(Instant.parse("2026-11-29T03:00:00Z"), ZoneId.of("Asia/Ho_Chi_Minh"));

    private final CourseOrderRepository orders = mock(CourseOrderRepository.class);
    private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
    private final SalesStatsService service = new SalesStatsService(orders, enrollments, DONG_HO);

    @Test
    void doanhThuBaMuoiNgayVaTungNgayTrongHaiTuanTheoGioVietNam() {
        when(orders.paidSince(any())).thenReturn(List.of(
                // 01:00 ngày 29 giờ Việt Nam.
                new PaidOrderRow(LocalDateTime.of(2026, 11, 28, 18, 0), 100),
                // 23:00 ngày 28.
                new PaidOrderRow(LocalDateTime.of(2026, 11, 28, 16, 0), 200),
                new PaidOrderRow(LocalDateTime.of(2026, 11, 1, 0, 0), 400)));

        DashboardResponse.SalesStats sales = service.stats();

        assertThat(sales.revenueLast30DaysVnd()).isEqualTo(700);
        assertThat(sales.daily()).hasSize(14);
        assertThat(sales.daily().getFirst()).isEqualTo(new DashboardResponse.DailyRevenue(LocalDate.of(2026, 11, 16), 0, 0));
        assertThat(sales.daily().get(12)).isEqualTo(new DashboardResponse.DailyRevenue(LocalDate.of(2026, 11, 28), 200, 1));
        assertThat(sales.daily().get(13)).isEqualTo(new DashboardResponse.DailyRevenue(LocalDate.of(2026, 11, 29), 100, 1));
        // 30 ngày gồm hôm nay: từ 00:00 ngày 31/10 giờ Việt Nam, tức 17:00 ngày 30/10 giờ UTC.
        verify(orders).paidSince(LocalDateTime.of(2026, 10, 30, 17, 0));
    }

    @Test
    void chuyenDonQuaHanTruocKhiDemTrangThai() {
        when(orders.countByStatus(OrderStatus.PENDING_PAYMENT)).thenReturn(1L);
        when(orders.countByStatus(OrderStatus.PAID)).thenReturn(2L);
        when(orders.countByStatus(OrderStatus.EXPIRED)).thenReturn(3L);
        when(orders.countByStatus(OrderStatus.REFUNDED)).thenReturn(4L);
        when(orders.countNeedingRefund()).thenReturn(5L);
        when(orders.totalRevenue()).thenReturn(900L);
        when(enrollments.countByStatus(EnrollmentStatus.ACTIVE)).thenReturn(6L);

        DashboardResponse.SalesStats sales = service.stats();

        assertThat(sales.orders()).isEqualTo(new DashboardResponse.OrderCounts(1, 2, 3, 4));
        assertThat(sales.needsRefund()).isEqualTo(5);
        assertThat(sales.revenueVnd()).isEqualTo(900);
        assertThat(sales.activeEnrollments()).isEqualTo(6);
        InOrder thuTu = inOrder(orders);
        thuTu.verify(orders).expirePending(LocalDateTime.of(2026, 11, 29, 3, 0));
        thuTu.verify(orders).countByStatus(OrderStatus.PENDING_PAYMENT);
    }
}
