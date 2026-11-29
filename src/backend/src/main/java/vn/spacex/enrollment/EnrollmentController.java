package vn.spacex.enrollment;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.auth.AppUserDetails;

import java.util.List;

// SecurityConfig đòi đăng nhập cho mọi "/api/**" còn lại (chỉ vài đường dẫn GET của /api/courses là công khai).
@RestController
@RequestMapping("/api")
public class EnrollmentController {

    private final EnrollmentService enrollmentService;

    public EnrollmentController(EnrollmentService enrollmentService) {
        this.enrollmentService = enrollmentService;
    }

    @PostMapping("/courses/{slug}/enroll")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void enrollFree(@AuthenticationPrincipal AppUserDetails me, @PathVariable String slug) {
        enrollmentService.enrollFree(me.id(), slug);
    }

    @GetMapping("/me/courses")
    List<MyCourseResponse> myCourses(@AuthenticationPrincipal AppUserDetails me) {
        return enrollmentService.listMine(me.id());
    }
}
