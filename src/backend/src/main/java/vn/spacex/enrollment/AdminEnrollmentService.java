package vn.spacex.enrollment;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.common.api.LikePatterns;
import vn.spacex.common.api.PageResponse;
import vn.spacex.course.Course;
import vn.spacex.course.CourseNotFoundException;
import vn.spacex.course.CourseRepository;
import vn.spacex.course.CourseStatus;
import vn.spacex.user.Emails;
import vn.spacex.user.User;
import vn.spacex.user.UserNotFoundException;
import vn.spacex.user.UserRepository;

// adminId do controller lấy từ session. Chỉ ADMIN tới được đây (luật "/api/admin/**" trong SecurityConfig).
@Service
public class AdminEnrollmentService {

    private final EnrollmentRepository enrollments;
    private final UserRepository users;
    private final CourseRepository courses;

    public AdminEnrollmentService(EnrollmentRepository enrollments, UserRepository users, CourseRepository courses) {
        this.enrollments = enrollments;
        this.users = users;
        this.courses = courses;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminEnrollmentResponse> list(Long courseId, EnrollmentStatus status, String q, int page,
                                                      int size) {
        return PageResponse.of(
                enrollments.search(courseId, status, LikePatterns.contains(q), PageRequest.of(page, size)),
                AdminEnrollmentResponse::of);
    }

    // Cấp tay: ghi người cấp. Dòng đã thu hồi được mở lại vì mỗi người và khóa chỉ có một dòng.
    @Transactional
    public AdminEnrollmentResponse grant(long adminId, String email, long courseId) {
        User user = users.findByEmail(Emails.normalize(email)).orElseThrow(UserNotFoundException::new);
        Course course = courses.findById(courseId).orElseThrow(CourseNotFoundException::new);
        if (course.getStatus() == CourseStatus.DRAFT) {
            throw EnrollmentConflictException.draftCourse();
        }
        if (enrollments.existsByUserIdAndCourseIdAndStatus(user.getId(), courseId, EnrollmentStatus.ACTIVE)) {
            throw EnrollmentConflictException.alreadyActive();
        }
        enrollments.grantByAdmin(user.getId(), courseId, adminId);
        return enrollments.findAdminRow(user.getId(), courseId)
                .map(AdminEnrollmentResponse::of)
                .orElseThrow(EnrollmentNotFoundException::new);
    }

    // Quyền mua bằng đơn còn hiệu lực thì phải đi qua hoàn tiền, để đơn và quyền học không lệch nhau.
    @Transactional
    public AdminEnrollmentResponse revoke(long enrollmentId) {
        Enrollment enrollment = enrollments.findForUpdate(enrollmentId)
                .orElseThrow(EnrollmentNotFoundException::new);
        if (enrollment.getStatus() == EnrollmentStatus.REVOKED) {
            throw EnrollmentConflictException.alreadyRevoked();
        }
        if (enrollment.getSource() == EnrollmentSource.ORDER
                && enrollments.countPaidOrders(enrollment.getUserId(), enrollment.getCourseId()) > 0) {
            throw EnrollmentConflictException.boughtByOrder();
        }
        enrollment.revoke();
        return enrollments.findAdminRow(enrollment.getUserId(), enrollment.getCourseId())
                .map(AdminEnrollmentResponse::of)
                .orElseThrow(EnrollmentNotFoundException::new);
    }
}
