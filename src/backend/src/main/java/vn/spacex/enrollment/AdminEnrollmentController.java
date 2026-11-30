package vn.spacex.enrollment;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.common.api.PageResponse;

@RestController
@RequestMapping("/api/admin/enrollments")
public class AdminEnrollmentController {

    private final AdminEnrollmentService service;

    public AdminEnrollmentController(AdminEnrollmentService service) {
        this.service = service;
    }

    @GetMapping
    PageResponse<AdminEnrollmentResponse> list(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) EnrollmentStatus status,
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return service.list(courseId, status, q, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    AdminEnrollmentResponse grant(@AuthenticationPrincipal AppUserDetails me,
                                  @Valid @RequestBody GrantEnrollmentRequest request) {
        return service.grant(me.id(), request.email(), request.courseId());
    }

    @PostMapping("/{id}/revoke")
    AdminEnrollmentResponse revoke(@PathVariable Long id) {
        return service.revoke(id);
    }
}
