package vn.spacex.agent;

import org.junit.jupiter.api.Test;
import vn.spacex.ai.ToolCall;
import vn.spacex.course.CategoryResponse;
import vn.spacex.course.CourseAccessType;
import vn.spacex.course.CourseLevel;
import vn.spacex.course.CourseResponse;
import vn.spacex.course.CourseService;
import vn.spacex.knowledge.KnowledgeChunkRepository;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AgentToolsTest {

    private final CourseService courseService = mock(CourseService.class);
    private final AgentTools tools = new AgentTools(courseService, mock(KnowledgeChunkRepository.class));

    private static CourseResponse khoa(long id, String slug, CourseAccessType loai, long hocPhi) {
        return new CourseResponse(id, slug, "Khóa " + slug, null, null, 0,
                new CategoryResponse(1L, "nhom", "Nhóm"), CourseLevel.BASIC, 0, hocPhi, loai);
    }

    // Khóa trả phí chưa công bố học phí (0 trong database) không phải khóa rẻ.
    @Test
    void locTheoHocPhiToiDaBoKhoaTraPhiChuaCoGia() {
        when(courseService.listCourses(any())).thenReturn(List.of(
                khoa(1, "chua-co-gia", CourseAccessType.PAID, 0),
                khoa(2, "dat", CourseAccessType.PAID, 1_500_000),
                khoa(3, "re", CourseAccessType.PAID, 300_000),
                khoa(4, "mien-phi", CourseAccessType.FREE, 900_000)));
        Evidence evidence = new Evidence();

        Map<String, Object> result = tools.execute(
                new ToolCall("c", "searchCourses", Map.of("maxTuitionVnd", 500_000)), null, evidence);

        assertThat(result.get("totalFound")).isEqualTo(2);
        assertThat(evidence.cards()).extracting(CourseCard::slug).containsExactly("re", "mien-phi");
    }
}
