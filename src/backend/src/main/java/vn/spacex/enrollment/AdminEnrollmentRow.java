package vn.spacex.enrollment;

// Một ghi danh kèm người học, tên khóa và người cấp (null nếu không phải cấp tay). Do truy vấn của repository tạo.
public record AdminEnrollmentRow(Enrollment enrollment, String userEmail, String userDisplayName, String courseTitle,
                                 String grantedByName) {
}
