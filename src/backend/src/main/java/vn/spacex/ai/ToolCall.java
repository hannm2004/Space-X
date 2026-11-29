package vn.spacex.ai;

import java.util.Map;

// Do mô hình sinh ra nên không đáng tin: tên và tham số phải kiểm trước khi dùng. id có thể null.
public record ToolCall(String id, String name, Map<String, Object> arguments) {
}
