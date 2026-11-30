package vn.spacex.enrollment;

// 409 với câu cố định, không chứa dữ liệu người gửi.
public class EnrollmentConflictException extends RuntimeException {

    private EnrollmentConflictException(String message) {
        super(message);
    }

    static EnrollmentConflictException alreadyActive() {
        return new EnrollmentConflictException("Người dùng đã có quyền học khóa này");
    }

    static EnrollmentConflictException alreadyRevoked() {
        return new EnrollmentConflictException("Quyền học này đã được thu hồi");
    }

    static EnrollmentConflictException boughtByOrder() {
        return new EnrollmentConflictException("Quyền học này mua bằng đơn hàng: dùng Hoàn tiền ở trang đơn hàng");
    }

    static EnrollmentConflictException draftCourse() {
        return new EnrollmentConflictException("Khóa nháp chưa mở cho người học");
    }
}
