package vn.spacex.enrollment;

import vn.spacex.course.CourseAccessType;

// Một khóa trong "Khóa học của tôi". Do truy vấn của EnrollmentRepository tạo.
public record MyCourseResponse(Long courseId, String courseSlug, String courseTitle, CourseAccessType accessType,
                               EnrollmentSource source) {
}
