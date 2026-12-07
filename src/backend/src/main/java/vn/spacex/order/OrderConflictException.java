package vn.spacex.order;

// Yêu cầu hợp lệ nhưng không làm được với trạng thái hiện tại (409). Thông báo là câu cố định, không chứa dữ liệu
// người gửi nên trả thẳng cho người dùng.
public class OrderConflictException extends RuntimeException {

    private OrderConflictException(String message) {
        super(message);
    }

    static OrderConflictException freeCourse() {
        return new OrderConflictException("Khóa học miễn phí, bạn không cần mua");
    }

    static OrderConflictException alreadyEnrolled() {
        return new OrderConflictException("Bạn đã có quyền học khóa này");
    }

    static OrderConflictException notForSale() {
        return new OrderConflictException("Khóa học chưa mở bán");
    }

    static OrderConflictException notConfirmable() {
        return new OrderConflictException("Đơn hàng không ở trạng thái xác nhận được");
    }

    static OrderConflictException notRefundable() {
        return new OrderConflictException("Chỉ hoàn tiền được đơn đã thanh toán");
    }

    static OrderConflictException duplicateReference() {
        return new OrderConflictException("Mã giao dịch này đã được ghi nhận");
    }

    static OrderConflictException notPayable() {
        return new OrderConflictException("Đơn hàng không còn chờ thanh toán");
    }
}
