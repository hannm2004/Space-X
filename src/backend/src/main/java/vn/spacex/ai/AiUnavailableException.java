package vn.spacex.ai;

// Thông báo chỉ để ghi log, không trả cho người dùng. Không đưa khóa API hay nội dung câu hỏi vào đây.
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message) {
        super(message);
    }
}
