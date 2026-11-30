package vn.spacex.enrollment;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    boolean existsByUserIdAndCourseIdAndStatus(Long userId, Long courseId, EnrollmentStatus status);

    // "Khóa học của tôi": ghi danh còn hiệu lực ở khóa đang đăng hoặc đã lưu trữ, mới nhất trước. Khóa nháp không hiện
    // vì người học không đọc được.
    @Query("""
            select new vn.spacex.enrollment.MyCourseResponse(c.id, c.slug, c.title, c.accessType, e.source)
            from Enrollment e, Course c
            where c.id = e.courseId and e.userId = :userId
              and e.status = vn.spacex.enrollment.EnrollmentStatus.ACTIVE
              and c.status <> vn.spacex.course.CourseStatus.DRAFT
            order by e.id desc""")
    List<MyCourseResponse> findMyCourses(@Param("userId") long userId);

    // "Học miễn phí": chưa có dòng thì thêm, đã thu hồi thì mở lại, đang hiệu lực thì giữ nguyên nguồn cũ. Một câu
    // lệnh duy nhất nên bấm đúp hay hai tab cùng bấm cũng chỉ có một dòng (UNIQUE user_id, course_id).
    // MySQL gán lần lượt từ trên xuống, nên "status" phải đứng cuối.
    @Transactional
    @Modifying
    @Query(value = """
            insert into enrollments (user_id, course_id, status, source)
            values (:userId, :courseId, 'ACTIVE', 'FREE')
            on duplicate key update
                source = if(status = 'ACTIVE', source, 'FREE'),
                granted_by = if(status = 'ACTIVE', granted_by, null),
                status = 'ACTIVE'""", nativeQuery = true)
    void grantFree(@Param("userId") long userId, @Param("courseId") long courseId);

    // Cấp quyền sau khi đơn được trả: chưa có dòng thì thêm, đã thu hồi thì mở lại, đang có hiệu lực thì giữ nguyên.
    // MySQL gán lần lượt từ trên xuống, nên "status" phải đứng cuối để hai dòng trên còn thấy trạng thái cũ.
    @Modifying
    @Query(value = """
            insert into enrollments (user_id, course_id, status, source)
            values (:userId, :courseId, 'ACTIVE', 'ORDER')
            on duplicate key update
                source = if(status = 'ACTIVE', source, 'ORDER'),
                granted_by = if(status = 'ACTIVE', granted_by, null),
                status = 'ACTIVE'""", nativeQuery = true)
    void grantFromOrder(@Param("userId") long userId, @Param("courseId") long courseId);

    // Thu hồi quyền mua bằng đơn (hoàn tiền). Quyền từ nguồn khác không đụng tới.
    @Modifying
    @Query("""
            update Enrollment e set e.status = vn.spacex.enrollment.EnrollmentStatus.REVOKED
            where e.userId = :userId and e.courseId = :courseId
              and e.status = vn.spacex.enrollment.EnrollmentStatus.ACTIVE
              and e.source = vn.spacex.enrollment.EnrollmentSource.ORDER""")
    void revokeOrderGrant(@Param("userId") long userId, @Param("courseId") long courseId);

    // ---------- Quản trị ----------

    // Admin cấp tay: chưa có dòng thì thêm, đã thu hồi thì mở lại, đang hiệu lực thì giữ nguyên. "status" đứng cuối.
    @Modifying(clearAutomatically = true)
    @Query(value = """
            insert into enrollments (user_id, course_id, status, source, granted_by)
            values (:userId, :courseId, 'ACTIVE', 'ADMIN', :adminId)
            on duplicate key update
                source = if(status = 'ACTIVE', source, 'ADMIN'),
                granted_by = if(status = 'ACTIVE', granted_by, :adminId),
                status = 'ACTIVE'""", nativeQuery = true)
    void grantByAdmin(@Param("userId") long userId, @Param("courseId") long courseId,
                      @Param("adminId") long adminId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Enrollment e where e.id = :id")
    Optional<Enrollment> findForUpdate(@Param("id") long id);

    // Native để package enrollment không phụ thuộc package order.
    @Query(value = """
            select count(*) from orders o
            where o.user_id = :userId and o.course_id = :courseId and o.status = 'PAID'""", nativeQuery = true)
    long countPaidOrders(@Param("userId") long userId, @Param("courseId") long courseId);

    long countByStatus(EnrollmentStatus status);

    @Query("""
            select new vn.spacex.enrollment.AdminEnrollmentRow(e, u.email, u.displayName, c.title, g.displayName)
            from Enrollment e
            join User u on u.id = e.userId
            join Course c on c.id = e.courseId
            left join User g on g.id = e.grantedBy
            where e.userId = :userId and e.courseId = :courseId""")
    Optional<AdminEnrollmentRow> findAdminRow(@Param("userId") long userId, @Param("courseId") long courseId);

    // Tham số null nghĩa là không lọc. Người gọi đã thoát \ % _ trong pattern (LikePatterns).
    @Query(value = """
            select new vn.spacex.enrollment.AdminEnrollmentRow(e, u.email, u.displayName, c.title, g.displayName)
            from Enrollment e
            join User u on u.id = e.userId
            join Course c on c.id = e.courseId
            left join User g on g.id = e.grantedBy
            where (:courseId is null or e.courseId = :courseId)
              and (:status is null or e.status = :status)
              and (:pattern is null
                   or u.email like :pattern escape '\\' or u.displayName like :pattern escape '\\')
            order by e.id desc""",
            countQuery = """
            select count(e) from Enrollment e
            join User u on u.id = e.userId
            where (:courseId is null or e.courseId = :courseId)
              and (:status is null or e.status = :status)
              and (:pattern is null
                   or u.email like :pattern escape '\\' or u.displayName like :pattern escape '\\')""")
    Page<AdminEnrollmentRow> search(@Param("courseId") Long courseId, @Param("status") EnrollmentStatus status,
                                    @Param("pattern") String pattern, Pageable pageable);
}
