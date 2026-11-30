package vn.spacex.agent;

import vn.spacex.access.Reader;
import vn.spacex.ai.ToolCall;
import vn.spacex.ai.ToolSpec;

import java.util.List;
import java.util.Map;

// Các công cụ mô hình được gọi. reader là người hỏi do máy chủ gắn vào (null là khách): mô hình không điều khiển được.
public interface AgentToolbox {

    List<ToolSpec> specs();

    // Tên lạ hoặc tham số sai không ném lỗi: trả {"error": ...} cho mô hình.
    Map<String, Object> execute(ToolCall call, Reader reader, Evidence evidence);
}
