package vn.spacex.ai;

import java.util.List;

// toolCalls rỗng nghĩa là text là câu trả lời cuối. providerContent chỉ dùng để gửi trả lại lượt gọi công cụ.
public record ModelReply(String text, List<ToolCall> toolCalls, Object providerContent) {
}
