package vn.spacex.agent;

import org.junit.jupiter.api.Test;
import vn.spacex.ai.ToolCall;
import vn.spacex.course.CategoryResponse;
import vn.spacex.course.CourseAccessType;
import vn.spacex.course.CourseLevel;
import vn.spacex.course.CourseResponse;
import vn.spacex.course.CourseService;
import vn.spacex.knowledge.KnowledgeSearch;
import vn.spacex.knowledge.Passage;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AgentToolsTest {

    private final CourseService courseService = mock(CourseService.class);
    private final KnowledgeSearch knowledge = mock(KnowledgeSearch.class);
    private final AgentTools tools = new AgentTools(courseService, knowledge);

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

    // L7: hỏi học phí một khóa thì mô hình hay tìm cả danh sách trước; nếu câu trả lời không trích dẫn khóa nào thì chỉ
    // thẻ của khóa đã mở bằng getCourseDetail được giữ, không đưa các khóa chỉ tình cờ nằm trong kết quả tìm.
    @Test
    void khongTrichDanKhoaNaoThiChiGiuTheCuaKhoaDaMoChiTiet() {
        when(courseService.listCourses(any())).thenReturn(List.of(
                khoa(1, "python", CourseAccessType.PAID, 499_000),
                khoa(2, "excel", CourseAccessType.PAID, 299_000),
                khoa(3, "sql", CourseAccessType.PAID, 399_000)));
        Evidence evidence = new Evidence();

        tools.execute(new ToolCall("a", "searchCourses", Map.of()), null, evidence);
        tools.execute(new ToolCall("b", "getCourseDetail", Map.of("slug", "excel")), null, evidence);

        assertThat(evidence.cardsFor(List.of())).extracting(CourseCard::slug).containsExactly("excel");
    }

    @Test
    void khachTimKienThucNhanTrangThongTinKemTrichDanVaGhiChu() {
        when(knowledge.search("hoàn tiền", null, 3)).thenReturn(List.of(new Passage("site:hoan-tien",
                "Hướng dẫn thanh toán — Hoàn tiền", "x".repeat(2000), "/huong-dan-thanh-toan#muc-hoan-tien")));
        Evidence evidence = new Evidence();

        Map<String, Object> result = tools.execute(
                new ToolCall("c", "searchKnowledge", Map.of("query", "hoàn tiền")), null, evidence);

        assertThat(result).containsKey("note");
        assertThat((List<?>) result.get("results")).hasSize(1);
        assertThat(result.toString().length()).isLessThan(1300);
        assertThat(evidence.citation(1)).get().extracting(Citation::path)
                .isEqualTo("/huong-dan-thanh-toan#muc-hoan-tien");
    }
}
