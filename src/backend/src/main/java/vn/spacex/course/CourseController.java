package vn.spacex.course;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.access.Reader;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.lesson.LessonSummaryResponse;
import vn.spacex.lesson.ModuleSummaryResponse;

import java.util.List;

// Hai đường dẫn GET này công khai (SecurityConfig); mọi đường dẫn khác dưới /api/courses vẫn đòi đăng nhập.
@RestController
@RequestMapping("/api/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    // duration (số giờ) và price (đồng) là khoảng "min-max"; sort là price_asc hoặc price_desc.
    @GetMapping
    List<CourseResponse> list(@RequestParam(required = false) String category,
                              @RequestParam(required = false) CourseLevel level,
                              @RequestParam(required = false) String duration,
                              @RequestParam(required = false) String price,
                              @RequestParam(required = false) String sort) {
        return courseService.listCourses(CourseFilter.of(category, level, duration, price, sort));
    }

    // Công khai: khách (me == null) chỉ thấy đề cương khóa đang đăng; đã đăng nhập thì thêm khóa lưu trữ mình còn được học.
    @GetMapping("/{slug}/lessons")
    List<LessonSummaryResponse> lessons(@AuthenticationPrincipal AppUserDetails me, @PathVariable String slug) {
        return courseService.listPublishedLessons(slug, me == null ? null : Reader.of(me));
    }

    // Module của đề cương, cùng quyền xem với danh sách bài.
    @GetMapping("/{slug}/modules")
    List<ModuleSummaryResponse> modules(@AuthenticationPrincipal AppUserDetails me, @PathVariable String slug) {
        return courseService.listModules(slug, me == null ? null : Reader.of(me));
    }
}
