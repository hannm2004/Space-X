package vn.spacex.enrollment;

import java.time.Instant;
import java.time.ZoneOffset;

// Có email và tên người học: chỉ Admin được xem.
public record AdminEnrollmentResponse(Long id, String userEmail, String userDisplayName, Long courseId,
                                      String courseTitle, EnrollmentStatus status, EnrollmentSource source,
                                      String grantedByName, Instant createdAt) {

    static AdminEnrollmentResponse of(AdminEnrollmentRow row) {
        Enrollment enrollment = row.enrollment();
        return new AdminEnrollmentResponse(enrollment.getId(), row.userEmail(), row.userDisplayName(),
                enrollment.getCourseId(), row.courseTitle(), enrollment.getStatus(), enrollment.getSource(),
                row.grantedByName(), enrollment.getCreatedAt().toInstant(ZoneOffset.UTC));
    }
}
