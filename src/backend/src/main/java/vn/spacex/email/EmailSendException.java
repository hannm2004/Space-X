package vn.spacex.email;

// Gửi thư không được. Thông điệp chỉ có mã trạng thái hoặc loại lỗi, không chứa khóa API, địa chỉ hay nội dung thư.
public class EmailSendException extends RuntimeException {

    public EmailSendException(String message) {
        super(message);
    }
}
