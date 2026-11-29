package vn.spacex.enrollment;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.course.Course;
import vn.spacex.course.CourseAccessType;
import vn.spacex.course.CourseNotFoundException;
import vn.spacex.course.CourseRepository;
import vn.spacex.course.CourseStatus;

import java.util.List;

// userId do controller lấy từ session, không bao giờ từ dữ liệu trình duyệt gửi lên.
@Service
public class EnrollmentService {

    private final CourseRepository courseRepository;
    private final EnrollmentRepository enrollmentRepository;

    public EnrollmentService(CourseRepository courseRepository, EnrollmentRepository enrollmentRepository) {
        this.courseRepository = courseRepository;
        this.enrollmentRepository = enrollmentRepository;
    }

    // Ghi danh khóa miễn phí chỉ để khóa hiện ở "Khóa học của tôi"; quyền đọc không phụ thuộc vào dòng này (D40).
    public void enrollFree(long userId, String courseSlug) {
        // Khóa nháp, đã lưu trữ và không tồn tại cùng một lỗi.
        Course course = courseRepository.findBySlug(courseSlug)
                .filter(found -> found.getStatus() == CourseStatus.PUBLISHED)
                .orElseThrow(CourseNotFoundException::new);
        if (course.getAccessType() != CourseAccessType.FREE) {
            throw new CourseRequiresPurchaseException();
        }
        enrollmentRepository.grantFree(userId, course.getId());
    }

    @Transactional(readOnly = true)
    public List<MyCourseResponse> listMine(long userId) {
        return enrollmentRepository.findMyCourses(userId);
    }
}
