package vn.spacex.enrollment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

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
}
