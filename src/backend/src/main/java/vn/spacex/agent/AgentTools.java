package vn.spacex.agent;

import org.springframework.stereotype.Component;
import vn.spacex.access.Reader;
import vn.spacex.ai.ToolCall;
import vn.spacex.ai.ToolSpec;
import vn.spacex.course.CourseAccessType;
import vn.spacex.course.CourseFilter;
import vn.spacex.course.CourseLevel;
import vn.spacex.course.CourseResponse;
import vn.spacex.course.CourseService;
import vn.spacex.knowledge.KnowledgeSearch;
import vn.spacex.knowledge.Passage;
import vn.spacex.lesson.LessonSummaryResponse;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

// Đúng ba công cụ, cả ba chỉ đọc. Không có công cụ ghi, không để mô hình sinh SQL, không công cụ nào trả dữ liệu cá
// nhân. Thông tin khóa đi qua CourseService (chỉ khóa và bài đã đăng, đúng như trang công khai); nội dung bài đi qua
// KnowledgeSearch, nơi truy vấn có AccessRules.
@Component
public class AgentTools implements AgentToolbox {

    private static final int MAX_QUERY = 200;
    private static final int MAX_KEYWORD = 100;
    private static final int MAX_SLUG = 150;
    private static final int MAX_LIMIT = 5;
    private static final int DEFAULT_KNOWLEDGE_LIMIT = 3;
    private static final int MAX_DESCRIPTION = 600;
    private static final int MAX_CHUNK = 900;
    private static final int MAX_OUTLINE = 60;

    // Từ hỏi chung chung, so ở dạng đã bỏ dấu: để lại thì khóa nào cũng khớp.
    private static final Set<String> STOPWORDS = Set.of("khoa", "hoc", "mon", "lop", "cho", "nguoi", "ve", "cac", "nao",
            "co", "la", "gi", "bao", "nhieu", "gia", "phi", "toi", "minh", "muon", "can", "va", "cua", "mot", "nhung",
            "the", "thi", "duoc", "khong", "o", "den", "tu", "chon", "phu", "hop");

    private final CourseService courseService;
    private final KnowledgeSearch knowledge;

    public AgentTools(CourseService courseService, KnowledgeSearch knowledge) {
        this.courseService = courseService;
        this.knowledge = knowledge;
    }

    // Lỗi tham số: thông báo cố định, trả cho mô hình để nó gọi lại cho đúng.
    private static final class BadArgument extends RuntimeException {
        BadArgument(String message) {
            super(message);
        }
    }

    @Override
    public List<ToolSpec> specs() {
        Map<String, Object> limit = Map.of("type", "integer", "description", "Số kết quả, 1 đến 5");
        return List.of(
                new ToolSpec("searchCourses",
                        "Tìm khóa học đang mở của SPACE-X. Trả loại khóa (FREE hoặc PAID) và học phí thật từ hệ thống. "
                                + "Gọi không tham số để lấy danh sách chung.",
                        schema(Map.of(
                                "keyword", text("Chủ đề cần tìm, ví dụ: excel, mạng máy tính"),
                                "level", Map.of("type", "string", "enum", List.of("BASIC", "ADVANCED", "EXPERT")),
                                "maxTuitionVnd", Map.of("type", "integer", "description", "Học phí tối đa, đồng"),
                                "limit", limit))),
                new ToolSpec("getCourseDetail",
                        "Thông tin công khai của một khóa: mô tả, trình độ, học phí và đề cương (tên các bài). Dùng slug "
                                + "lấy từ searchCourses.",
                        schema(Map.of("slug", text("slug của khóa")), "slug")),
                new ToolSpec("searchKnowledge",
                        "Tìm trong nội dung bài học mà người hỏi được đọc và trong các trang thông tin (cách mua khóa, "
                                + "thanh toán, hoàn tiền, liên hệ, chính sách). Dùng cho câu hỏi kiến thức và câu hỏi "
                                + "về dịch vụ.",
                        schema(Map.of("query", text("Từ khóa của câu hỏi"), "limit", limit), "query")));
    }

    private static Map<String, Object> text(String description) {
        return Map.of("type", "string", "description", description);
    }

    private static Map<String, Object> schema(Map<String, Object> properties, String... required) {
        return Map.of("type", "object", "properties", properties, "required", List.of(required));
    }

    @Override
    public Map<String, Object> execute(ToolCall call, Reader reader, Evidence evidence) {
        try {
            return switch (call.name()) {
                case "searchCourses" -> searchCourses(call.arguments(), evidence);
                case "getCourseDetail" -> courseDetail(call.arguments(), evidence);
                case "searchKnowledge" -> searchKnowledge(call.arguments(), reader, evidence);
                default -> Map.of("error", "Không có công cụ này");
            };
        } catch (BadArgument e) {
            return Map.of("error", e.getMessage());
        }
    }

    private Map<String, Object> searchCourses(Map<String, Object> arguments, Evidence evidence) {
        String keyword = optionalText(arguments, "keyword", MAX_KEYWORD);
        CourseLevel level = level(optionalText(arguments, "level", MAX_KEYWORD));
        Long maxTuition = optionalInteger(arguments, "maxTuitionVnd", 0, Long.MAX_VALUE);
        int limit = limit(arguments, MAX_LIMIT);

        Set<String> wanted = words(keyword == null ? "" : keyword).stream()
                .filter(word -> !STOPWORDS.contains(word))
                .collect(Collectors.toSet());
        record Scored(CourseResponse course, long score) {
        }
        List<CourseResponse> matched = courseService.listCourses(CourseFilter.browse(level)).stream()
                .filter(course -> maxTuition == null || isAffordable(course, maxTuition))
                .map(course -> new Scored(course, score(course, wanted)))
                .filter(scored -> wanted.isEmpty() || scored.score() > 0)
                // sorted giữ thứ tự hiển thị giữa các khóa bằng điểm.
                .sorted(Comparator.comparingLong(Scored::score).reversed())
                .map(Scored::course)
                .toList();
        // totalFound cho mô hình biết danh sách đã bị cắt.
        return Map.of("totalFound", matched.size(),
                "courses", matched.stream().limit(limit).map(course -> describe(course, evidence)).toList());
    }

    private Map<String, Object> courseDetail(Map<String, Object> arguments, Evidence evidence) {
        String slug = requiredText(arguments, "slug", MAX_SLUG);
        CourseResponse course = courseService.listCourses(CourseFilter.browse(null)).stream()
                .filter(found -> found.slug().equals(slug))
                .findFirst()
                .orElseThrow(() -> new BadArgument("Không có khóa đang mở với slug này"));
        Map<String, Object> result = describe(course, evidence);
        evidence.focus(course.slug());
        result.put("lessons", courseService.listPublishedLessons(course.slug()).stream()
                .limit(MAX_OUTLINE)
                .map(LessonSummaryResponse::title)
                .toList());
        return result;
    }

    // Khách không được đọc nội dung bài nào, kể cả bài của khóa miễn phí: KnowledgeSearch chỉ tìm trang công khai.
    private Map<String, Object> searchKnowledge(Map<String, Object> arguments, Reader reader, Evidence evidence) {
        String query = requiredText(arguments, "query", MAX_QUERY);
        int limit = limit(arguments, DEFAULT_KNOWLEDGE_LIMIT);
        List<Map<String, Object>> results = new ArrayList<>();
        for (Passage passage : knowledge.search(query, reader, limit)) {
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("source", evidence.source(passage.key(), passage.title(), passage.path()));
            result.put("title", passage.title());
            result.put("content", cut(passage.content(), MAX_CHUNK));
            results.add(result);
        }
        if (reader == null) {
            return Map.of("results", results,
                    "note", "Người hỏi chưa đăng nhập nên kết quả không gồm nội dung bài học.");
        }
        return Map.of("results", results);
    }

    private static Map<String, Object> describe(CourseResponse course, Evidence evidence) {
        String path = "/khoa-hoc/" + course.slug();
        int source = evidence.source("course:" + course.slug(), "Khóa " + course.title(), path);
        evidence.course(new CourseCard(course.slug(), course.title(), path, course.accessType().name(), price(course)));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("source", source);
        result.put("slug", course.slug());
        result.put("title", course.title());
        result.put("description", cut(course.description() == null ? "" : course.description(), MAX_DESCRIPTION));
        result.put("category", course.category() == null ? "" : course.category().name());
        result.put("level", course.level().name());
        result.put("totalHours", course.totalHours());
        result.put("lessonCount", course.lessonCount());
        result.put("accessType", course.accessType().name());
        if (course.accessType() == CourseAccessType.FREE) {
            result.put("priceNote", "Miễn phí");
        } else if (course.tuitionVnd() > 0) {
            result.put("tuitionVnd", course.tuitionVnd());
        } else {
            result.put("priceNote", "Chưa công bố học phí");
        }
        return result;
    }

    // Khóa trả phí chưa công bố học phí không được coi là rẻ.
    private static boolean isAffordable(CourseResponse course, long maxTuition) {
        if (course.accessType() == CourseAccessType.FREE) {
            return true;
        }
        return course.tuitionVnd() > 0 && course.tuitionVnd() <= maxTuition;
    }

    // Khóa miễn phí giá 0 dù còn học phí cũ trong database.
    private static long price(CourseResponse course) {
        return course.accessType() == CourseAccessType.FREE ? 0 : course.tuitionVnd();
    }

    private static long score(CourseResponse course, Set<String> wanted) {
        Set<String> has = words(String.join(" ", course.title(), String.valueOf(course.description()), course.slug(),
                course.category() == null ? "" : course.category().name()));
        return wanted.stream().filter(has::contains).count();
    }

    // Chữ thường, bỏ dấu tiếng Việt, tách theo ký tự không phải chữ hay số.
    private static Set<String> words(String text) {
        String plain = Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd');
        return Arrays.stream(plain.split("[^\\p{L}\\p{N}]+"))
                .filter(word -> !word.isEmpty())
                .collect(Collectors.toSet());
    }

    private static String cut(String text, int max) {
        return text.length() <= max ? text : text.substring(0, max) + "…";
    }

    private static String optionalText(Map<String, Object> arguments, String name, int max) {
        Object value = arguments.get(name);
        if (value == null) {
            return null;
        }
        if (!(value instanceof String text) || text.length() > max) {
            throw new BadArgument(name + " phải là chuỗi tối đa " + max + " ký tự");
        }
        return text.isBlank() ? null : text.strip();
    }

    private static String requiredText(Map<String, Object> arguments, String name, int max) {
        String value = optionalText(arguments, name, max);
        if (value == null) {
            throw new BadArgument("Thiếu " + name);
        }
        return value;
    }

    private static Long optionalInteger(Map<String, Object> arguments, String name, long min, long max) {
        Object value = arguments.get(name);
        if (value == null) {
            return null;
        }
        if (!(value instanceof Number number) || number.doubleValue() != Math.rint(number.doubleValue())
                || number.longValue() < min || number.longValue() > max) {
            throw new BadArgument(name + " không hợp lệ");
        }
        return number.longValue();
    }

    private static int limit(Map<String, Object> arguments, int fallback) {
        Long value = optionalInteger(arguments, "limit", 1, MAX_LIMIT);
        return value == null ? fallback : value.intValue();
    }

    private static CourseLevel level(String value) {
        if (value == null) {
            return null;
        }
        return Arrays.stream(CourseLevel.values())
                .filter(level -> level.name().equals(value))
                .findFirst()
                .orElseThrow(() -> new BadArgument("level phải là BASIC, ADVANCED hoặc EXPERT"));
    }
}
