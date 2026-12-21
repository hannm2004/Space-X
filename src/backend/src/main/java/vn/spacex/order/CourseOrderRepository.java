package vn.spacex.order;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.payment.Payment;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CourseOrderRepository extends JpaRepository<CourseOrder, Long> {

    // Hết hạn đơn khi có người đọc hay tạo đơn, và định kỳ bởi OrderExpiryJob. Điều kiện nằm trong câu UPDATE nên đơn vừa
    // được xác nhận không bị đổi ngược.
    @Transactional
    @Modifying(clearAutomatically = true)
    @Query("""
            update CourseOrder o set o.status = vn.spacex.order.OrderStatus.EXPIRED
            where o.status = vn.spacex.order.OrderStatus.PENDING_PAYMENT and o.expiresAt <= :now""")
    int expirePending(@Param("now") LocalDateTime now);

    Optional<CourseOrder> findByUserIdAndCourseIdAndStatus(Long userId, Long courseId, OrderStatus status);

    boolean existsByUserIdAndCourseIdAndStatus(Long userId, Long courseId, OrderStatus status);

    // Chỉ đọc, không khóa dòng (thư báo quản trị).
    Optional<CourseOrder> findByCode(String code);

    // Khóa dòng đến hết transaction: hai lần xác nhận cùng lúc phải xếp hàng, lần sau thấy đơn đã PAID.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CourseOrder o where o.id = :id")
    Optional<CourseOrder> findForUpdate(@Param("id") Long id);

    // Như findForUpdate nhưng tìm theo mã đơn: thông báo của cổng chỉ mang mã đơn.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CourseOrder o where o.code = :code")
    Optional<CourseOrder> findForUpdateByCode(@Param("code") String code);

    // Các lần trả thừa còn nằm ở đơn đã thanh toán của cùng người, cùng khóa; cũ nhất trước.
    @Query("""
            select p from Payment p, CourseOrder o
            where o.id = p.orderId and o.userId = :userId and o.courseId = :courseId
              and o.status = vn.spacex.order.OrderStatus.PAID and p.needsRefund = true
            order by p.id""")
    List<Payment> findExtraPayments(@Param("userId") Long userId, @Param("courseId") Long courseId);

    // Hai truy vấn của người mua luôn lọc theo userId: không có cách đọc đơn của người khác.
    @Query("""
            select new vn.spacex.order.OrderView(o, c.slug, c.title) from CourseOrder o, Course c
            where c.id = o.courseId and o.userId = :userId
            order by o.id desc""")
    List<OrderView> findViewsByUserId(@Param("userId") Long userId);

    @Query("""
            select new vn.spacex.order.OrderView(o, c.slug, c.title) from CourseOrder o, Course c
            where c.id = o.courseId and o.userId = :userId and o.code = :code""")
    Optional<OrderView> findViewByUserIdAndCode(@Param("userId") Long userId, @Param("code") String code);

    @Query("""
            select new vn.spacex.order.AdminOrderRow(o, u.email, u.displayName, c.title)
            from CourseOrder o, User u, Course c
            where u.id = o.userId and c.id = o.courseId and o.id = :id""")
    Optional<AdminOrderRow> findAdminRow(@Param("id") Long id);

    // Tham số null nghĩa là không lọc. Người gọi đã thoát \ % _ trong pattern (LikePatterns).
    @Query(value = """
            select new vn.spacex.order.AdminOrderRow(o, u.email, u.displayName, c.title)
            from CourseOrder o, User u, Course c
            where u.id = o.userId and c.id = o.courseId
              and (:status is null or o.status = :status)
              and (:pattern is null or o.code like :pattern escape '\\' or u.email like :pattern escape '\\')
              and (:needsRefund = false
                   or o.status <> vn.spacex.order.OrderStatus.REFUNDED
                      and exists (select p.id from Payment p where p.orderId = o.id and p.needsRefund = true))
            order by o.id desc""",
            countQuery = """
            select count(o) from CourseOrder o, User u
            where u.id = o.userId
              and (:status is null or o.status = :status)
              and (:pattern is null or o.code like :pattern escape '\\' or u.email like :pattern escape '\\')
              and (:needsRefund = false
                   or o.status <> vn.spacex.order.OrderStatus.REFUNDED
                      and exists (select p.id from Payment p where p.orderId = o.id and p.needsRefund = true))""")
    Page<AdminOrderRow> search(@Param("status") OrderStatus status, @Param("pattern") String pattern,
                               @Param("needsRefund") boolean needsRefund, Pageable pageable);

    // ---------- Số liệu cho trang tổng quan ----------

    long countByStatus(OrderStatus status);

    @Query("""
            select coalesce(sum(o.amountVnd), 0) from CourseOrder o
            where o.status = vn.spacex.order.OrderStatus.PAID""")
    long totalRevenue();

    @Query("""
            select new vn.spacex.order.PaidOrderRow(o.paidAt, o.amountVnd) from CourseOrder o
            where o.status = vn.spacex.order.OrderStatus.PAID and o.paidAt >= :since""")
    List<PaidOrderRow> paidSince(@Param("since") LocalDateTime since);

    @Query("""
            select new vn.spacex.order.CourseSales(c.id, c.title, count(o), sum(o.amountVnd))
            from CourseOrder o, Course c
            where c.id = o.courseId and o.status = vn.spacex.order.OrderStatus.PAID
            group by c.id, c.title
            order by sum(o.amountVnd) desc, c.id""")
    List<CourseSales> topCourses(Pageable pageable);

    @Query("""
            select new vn.spacex.order.RecentOrderRow(o.code, c.title, o.amountVnd, o.status, o.createdAt)
            from CourseOrder o, Course c
            where c.id = o.courseId
            order by o.id desc""")
    List<RecentOrderRow> recent(Pageable pageable);

    @Query("""
            select count(o) from CourseOrder o
            where o.status <> vn.spacex.order.OrderStatus.REFUNDED
              and exists (select p.id from Payment p where p.orderId = o.id and p.needsRefund = true)""")
    long countNeedingRefund();
}
