package vn.spacex.course;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.access.Reader;
import vn.spacex.image.CourseCoverService;
import vn.spacex.image.CoverImageLookup;
import vn.spacex.lesson.Lesson;
import vn.spacex.lesson.LessonCountByCourse;
import vn.spacex.lesson.LessonRepository;
import vn.spacex.lesson.LessonStatus;
import vn.spacex.lesson.LessonSummaryResponse;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final CoverImageLookup coverImageLookup;
    private final CourseCoverService courseCoverService;
    private final CategoryRepository categoryRepository;

    public CourseService(CourseRepository courseRepository, LessonRepository lessonRepository,
                         CoverImageLookup coverImageLookup, CourseCoverService courseCoverService,
                         CategoryRepository categoryRepository) {
        this.courseRepository = courseRepository;
        this.lessonRepository = lessonRepository;
        this.coverImageLookup = coverImageLookup;
        this.courseCoverService = courseCoverService;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories() {
        return categoryRepository.findAllByOrderBySortOrderAscIdAsc().stream().map(CategoryResponse::from).toList();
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

    // Khóa lưu trữ chỉ mở cho người còn được học nó, theo đúng quy tắc quyền chung (AccessRules), không viết lại ở đây.
    private boolean outlineVisible(Course course, Reader reader) {
        if (course.getStatus() == CourseStatus.PUBLISHED) {
            return true;
        }
        return course.getStatus() == CourseStatus.ARCHIVED && reader != null
                && courseRepository.countAccessible(course.getId(), reader.userId(), reader.admin()) > 0;
    }
}
