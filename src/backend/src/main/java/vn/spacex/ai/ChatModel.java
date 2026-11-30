package vn.spacex.ai;

import java.util.Optional;

// Mô hình ngôn ngữ có tool calling. Mọi lời gọi AI của dự án đi qua đây, nên test thay bằng mô hình giả và đổi nhà
// cung cấp không đụng tới vòng lặp của Agent.
public interface ChatModel {

    // Ném AiUnavailableException khi nhà cung cấp lỗi hoặc chưa cấu hình, AiTimeoutException khi quá thời gian chờ.
    ModelReply reply(ModelRequest request);

    // Mô hình dùng khi mô hình này lỗi hoặc quá chậm, nếu có cấu hình.
    default Optional<ChatModel> fallback() {
        return Optional.empty();
    }
}
