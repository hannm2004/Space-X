package vn.spacex.ai;

import java.util.List;

// systemInstruction chỉ chứa quy tắc do dự án viết; câu hỏi và dữ liệu từ công cụ nằm trong messages.
public record ModelRequest(String systemInstruction, List<ModelMessage> messages, List<ToolSpec> tools) {
}
