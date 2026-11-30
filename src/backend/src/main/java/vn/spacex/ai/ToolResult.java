package vn.spacex.ai;

import java.util.Map;

public record ToolResult(String id, String name, Map<String, Object> response) {
}
