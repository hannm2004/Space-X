package vn.spacex.agent;

import java.util.List;

// grounded = true khi câu trả lời trích dẫn ít nhất một nguồn thật sự được truy xuất ở lượt này.
public record AgentAnswer(String answer, boolean grounded, List<Citation> citations, List<CourseCard> cards,
                          List<ToolCallName> toolCalls) {
}
