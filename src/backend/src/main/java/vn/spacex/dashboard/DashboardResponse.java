package vn.spacex.dashboard;

import vn.spacex.order.CourseSales;
import vn.spacex.order.OrderStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

// Chỉ có số tổng hợp, không có email hay tên của ai (docs/API.md, GET /api/admin/dashboard).
public record DashboardResponse(UserStats users, LessonStats lessons, List<CourseStats> courses,
                                LearningStats learning, SalesStats sales) {

    public record UserStats(long total, long newLast7Days) {
    }

    public record LessonStats(long total, long draft, long published) {
    }

    // Mỗi khóa một dòng, kể cả khóa chưa có bài (draft = published = 0).
    public record CourseStats(Long courseId, String slug, String title, long draft, long published) {
    }

    // activeLearners: học sinh có ít nhất một dòng tiến độ (đã mở hoặc đã hoàn thành một bài).
    public record LearningStats(long activeLearners, long completedLessons) {
    }

    // revenueVnd: tổng tiền các đơn đang ở trạng thái đã thanh toán (đơn đã hoàn không tính).
    public record SalesStats(long revenueVnd, long revenueLast30DaysVnd, OrderCounts orders, long needsRefund,
                             long activeEnrollments, List<DailyRevenue> daily, List<CourseSales> topCourses,
                             List<RecentOrder> recentOrders) {
    }

    public record OrderCounts(long pending, long paid, long expired, long refunded) {
    }

    // Một ngày theo giờ Việt Nam.
    public record DailyRevenue(LocalDate date, long revenueVnd, long orders) {
    }

    public record RecentOrder(String code, String courseTitle, long amountVnd, OrderStatus status, Instant createdAt) {
    }
}
