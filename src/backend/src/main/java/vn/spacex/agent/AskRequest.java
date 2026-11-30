package vn.spacex.agent;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

// Chỉ nhận câu hỏi và lịch sử. Người hỏi là ai do session quyết định.
public record AskRequest(
        @NotBlank(message = "Chưa nhập câu hỏi")
        @Size(max = 500, message = "Câu hỏi tối đa 500 ký tự")
        String message,
        @Size(max = 6, message = "Chỉ gửi tối đa 6 lượt gần nhất")
        List<@NotNull @Valid HistoryItem> history) {

    public AskRequest {
        message = message == null ? null : message.strip();
        history = history == null ? List.of() : history;
    }
}
