package vn.spacex.dashboard;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.enrollment.EnrollmentStatus;
import vn.spacex.order.CourseOrderRepository;
import vn.spacex.order.OrderStatus;
import vn.spacex.order.PaidOrderRow;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

// Số liệu bán hàng của trang tổng quan. Không có thông tin của người mua.
@Service
public class SalesStatsService {

    // Ngày của biểu đồ theo giờ Việt Nam; database lưu giờ UTC.
    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int REVENUE_DAYS = 30;
    private static final int CHART_DAYS = 14;
    private static final int TOP_COURSES = 5;
    private static final int RECENT_ORDERS = 5;

    private final CourseOrderRepository orders;
    private final EnrollmentRepository enrollments;
    private final Clock clock;

    public SalesStatsService(CourseOrderRepository orders, EnrollmentRepository enrollments, Clock clock) {
        this.orders = orders;
        this.enrollments = enrollments;
        this.clock = clock;
    }

    // Không chỉ đọc: chuyển đơn quá hạn trước khi đếm, như khi đọc danh sách đơn.
    @Transactional
    public DashboardResponse.SalesStats stats() {
        orders.expirePending(LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC));
        DashboardResponse.OrderCounts counts = new DashboardResponse.OrderCounts(
                orders.countByStatus(OrderStatus.PENDING_PAYMENT), orders.countByStatus(OrderStatus.PAID),
                orders.countByStatus(OrderStatus.EXPIRED), orders.countByStatus(OrderStatus.REFUNDED));

        LocalDate today = LocalDate.ofInstant(clock.instant(), VIETNAM);
        LocalDateTime since = today.minusDays(REVENUE_DAYS - 1).atStartOfDay(VIETNAM)
                .withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime();
        List<PaidOrderRow> paid = orders.paidSince(since);

        return new DashboardResponse.SalesStats(
                orders.totalRevenue(),
                paid.stream().mapToLong(PaidOrderRow::amountVnd).sum(),
                counts,
                orders.countNeedingRefund(),
                enrollments.countByStatus(EnrollmentStatus.ACTIVE),
                daily(paid, today),
                orders.topCourses(PageRequest.of(0, TOP_COURSES)),
                orders.recent(PageRequest.of(0, RECENT_ORDERS)).stream()
                        .map(order -> new DashboardResponse.RecentOrder(order.code(), order.courseTitle(),
                                order.amountVnd(), order.status(), order.createdAt().toInstant(ZoneOffset.UTC)))
                        .toList());
    }

    // Đủ mọi ngày, kể cả ngày không bán được gì.
    private static List<DashboardResponse.DailyRevenue> daily(List<PaidOrderRow> paid, LocalDate today) {
        Map<LocalDate, List<PaidOrderRow>> byDay = paid.stream().collect(Collectors.groupingBy(
                row -> row.paidAt().toInstant(ZoneOffset.UTC).atZone(VIETNAM).toLocalDate()));
        List<DashboardResponse.DailyRevenue> days = new ArrayList<>();
        for (int back = CHART_DAYS - 1; back >= 0; back--) {
            LocalDate day = today.minusDays(back);
            List<PaidOrderRow> rows = byDay.getOrDefault(day, List.of());
            days.add(new DashboardResponse.DailyRevenue(day,
                    rows.stream().mapToLong(PaidOrderRow::amountVnd).sum(), rows.size()));
        }
        return days;
    }
}
