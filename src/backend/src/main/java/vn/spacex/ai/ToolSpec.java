package vn.spacex.ai;

import java.util.Map;

// parameters là JSON Schema của tham số công cụ.
public record ToolSpec(String name, String description, Map<String, Object> parameters) {
}
