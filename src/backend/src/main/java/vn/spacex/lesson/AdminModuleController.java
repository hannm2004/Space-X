package vn.spacex.lesson;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Chỉ ADMIN gọi được: luật "/api/admin/**" trong SecurityConfig.
@RestController
public class AdminModuleController {

    private final AdminModuleService service;

    public AdminModuleController(AdminModuleService service) {
        this.service = service;
    }

    @GetMapping("/api/admin/courses/{courseId}/modules")
    List<AdminModuleResponse> list(@PathVariable Long courseId) {
        return service.list(courseId);
    }

    @PostMapping("/api/admin/courses/{courseId}/modules")
    @ResponseStatus(HttpStatus.CREATED)
    AdminModuleResponse create(@PathVariable Long courseId, @Valid @RequestBody AdminModuleRequest request) {
        return service.create(courseId, request);
    }

    @PutMapping("/api/admin/modules/{id}")
    AdminModuleResponse update(@PathVariable Long id, @Valid @RequestBody AdminModuleRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/api/admin/modules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
