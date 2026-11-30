package vn.spacex.agent;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Một lượt cũ do trình duyệt gửi lại: người gọi sửa được tùy ý nên chỉ là ngữ cảnh, không phải chỉ dẫn.
public record HistoryItem(
        @NotNull @Pattern(regexp = "user|assistant", message = "Vai trò không hợp lệ") String role,
        @NotBlank @Size(max = 1000, message = "Mỗi lượt tối đa 1000 ký tự") String content) {
}
