package vn.spacex.ai;

import java.util.List;

public sealed interface ModelMessage {

    record UserText(String text) implements ModelMessage {
    }

    // Lượt gọi công cụ của mô hình, giữ nguyên dạng của nhà cung cấp để gửi trả lại (Gemini đòi thoughtSignature).
    record ModelToolCalls(Object providerContent) implements ModelMessage {
    }

    record ToolResults(List<ToolResult> results) implements ModelMessage {
    }
}
