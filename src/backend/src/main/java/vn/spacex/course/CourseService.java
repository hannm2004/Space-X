package vn.spacex.course;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.access.Reader;
import vn.spacex.image.CourseCoverService;
import vn.spacex.image.CoverImageLookup;
import vn.spacex.lesson.CourseModuleRepository;
import vn.spacex.lesson.Lesson;
import vn.spacex.lesson.LessonCountByCourse;
import vn.spacex.lesson.LessonRepository;
import vn.spacex.lesson.LessonStatus;
import vn.spacex.lesson.LessonSummaryResponse;
import vn.spacex.lesson.ModuleSummaryResponse;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final CoverImageLookup coverImageLookup;
    private final CourseCoverService courseCoverService;
    private final CategoryRepository categoryRepository;
    private final CourseModuleRepository moduleRepository;

    public CourseService(CourseRepository courseRepository, LessonRepository lessonRepository,
                         CoverImageLookup coverImageLookup, CourseCoverService courseCoverService,
                         CategoryRepository categoryRepository, CourseModuleRepository moduleRepository) {
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.coverImageLookup = coverImageLookup;
        this.courseCoverService = courseCoverService;
        this.categoryRepository = categoryRepository;
        this.moduleRepository = moduleRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories() {
        return categoryRepository.findAllByOrderBySortOrderAscIdAsc().stream().map(CategoryResponse::from).toList();
    }

    // L2: học phí 0 có hai nghĩa. Khóa miễn phí (FREE) là 0 thật; khóa trả phí (PAID) chưa nhập học phí chỉ là "đang cập
    // nhật". Mốc "Miễn phí" chỉ giữ loại thứ nhất; khi sắp theo học phí, loại thứ hai luôn xếp cuối ở cả hai chiều. Làm
    // ở đây vì cần cả loại khóa lẫn học phí, mà danh sách khóa công khai chỉ có vài chục dòng.
    private static List<Course> applyPriceRules(CourseFilter filter, List<Course> courses) {
        if (filter.freeOnly()) {
            return courses.stream().filter(course -> course.getAccessType() == CourseAccessType.FREE).toList();
        }
        if (filter.sort().getOrderFor("tuitionVnd") == null) {
            return courses;
        }
        // partitioningBy giữ nguyên thứ tự gốc trong từng nhóm.
        Map<Boolean, List<Course>> byPriced = courses.stream().collect(Collectors.partitioningBy(
                course -> course.getAccessType() == CourseAccessType.FREE || course.getTuitionVnd() > 0));
        return Stream.concat(byPriced.get(true).stream(), byPriced.get(false).stream()).toList();
    }

    // Mỗi khóa kèm nhóm, đường dẫn ảnh bìa (null nếu chưa có) và số bài đã đăng, mỗi thứ lấy bằng một truy vấn cho
    // cả danh sách.
    @Transactional(readOnly = true)
    public List<CourseResponse> listCourses(CourseFilter filter) {
        // Cột số giờ là SMALLINT nên chặn tham số ở giới hạn của kiểu đó.
        List<Course> courses = courseRepository.searchPublished(filter.categorySlug(), filter.level(),
                (int) Math.min(filter.hours().min(), Short.MAX_VALUE),
                (int) Math.min(filter.hours().max(), Short.MAX_VALUE),
                filter.tuition().min(), filter.tuition().max(), filter.sort());
        courses = applyPriceRules(filter, courses);
        Map<Long, CategoryResponse> categories = new HashMap<>();
        categoryRepository.findAll()
                .forEach(category -> categories.put(category.getId(), CategoryResponse.from(category)));
        Map<Long, String> slugsById = new LinkedHashMap<>();
        courses.forEach(course -> slugsById.put(course.getId(), course.getSlug()));
        Map<Long, String> covers = courseCoverService.urlsByCourseId(slugsById);
        // Học sinh chỉ thấy bài đã đăng, nên chỉ đếm PUBLISHED; khóa chưa có dòng nào thì là 0 bài.
        Map<Long, Long> publishedCounts = new HashMap<>();
        for (LessonCountByCourse row : lessonRepository.countLessonsByCourseAndStatus()) {
            if (row.getStatus() == LessonStatus.PUBLISHED) {
                publishedCounts.put(row.getCourseId(), row.getTotal());
            }
        }
        return courses.stream()
                .map(course -> CourseResponse.from(course, covers.get(course.getId()),
                        publishedCounts.getOrDefault(course.getId(), 0L).intValue(),
                        categories.get(course.getCategoryId())))
                .toList();
    }

    // Người gọi công khai (trợ lý AI): chỉ khóa đang đăng.
    @Transactional(readOnly = true)
    public List<LessonSummaryResponse> listPublishedLessons(String courseSlug) {
        return listPublishedLessons(courseSlug, null);
    }

    // Đề cương (tên bài) của khóa đang đăng là công khai; reader == null là khách. Khóa không tồn tại và khóa không được
    // xem trả cùng một 404; khóa đã đăng nhưng chưa có bài thì trả danh sách rỗng. Bài DRAFT bị loại ngay ở truy vấn,
    // nên bài nháp không bao giờ tới được người gọi.
    @Transactional(readOnly = true)
    public List<LessonSummaryResponse> listPublishedLessons(String courseSlug, Reader reader) {
        Course course = courseRepository.findBySlug(courseSlug)
                .filter(found -> outlineVisible(found, reader))
                .orElseThrow(CourseNotFoundException::new);
        List<Lesson> lessons = lessonRepository
                .findByCourseIdAndStatusOrderBySortOrderAscIdAsc(course.getId(), LessonStatus.PUBLISHED);
        Map<Long, String> covers = coverImageLookup.urlsByLessonId(lessons.stream().map(Lesson::getId).toList());
        return lessons.stream()
                .map(lesson -> LessonSummaryResponse.from(lesson, covers.get(lesson.getId())))
                .toList();
    }

    // Module của đề cương: cùng điều kiện xem với danh sách bài (khóa đang đăng là công khai). Chỉ trả tên và thứ tự; khóa
    // không có module thì danh sách rỗng và trang khóa hiển thị bài phẳng.
    @Transactional(readOnly = true)
    public List<ModuleSummaryResponse> listModules(String courseSlug, Reader reader) {
        Course course = courseRepository.findBySlug(courseSlug)
                .filter(found -> outlineVisible(found, reader))
                .orElseThrow(CourseNotFoundException::new);
        return moduleRepository.findByCourseIdOrderBySortOrderAscIdAsc(course.getId()).stream()
                .map(ModuleSummaryResponse::from)
                .toList();
    }

    // Khóa lưu trữ chỉ mở cho người còn được học nó, theo đúng quy tắc quyền chung (AccessRules), không viết lại ở đây.
    private boolean outlineVisible(Course course, Reader reader) {
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            return true;
        }
        return course.getStatus() == CourseStatus.ARCHIVED && reader != null
                && courseRepository.countAccessible(course.getId(), reader.userId(), reader.admin()) > 0;
    }
}
