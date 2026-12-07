package vn.spacex.lesson;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.spacex.course.CourseNotFoundException;
import vn.spacex.course.CourseRepository;

import java.util.List;

@Service
public class AdminModuleService {

    private final CourseModuleRepository modules;
    private final CourseRepository courses;

    public AdminModuleService(CourseModuleRepository modules, CourseRepository courses) {
        this.modules = modules;
        this.courses = courses;
    }

    @Transactional(readOnly = true)
    public List<AdminModuleResponse> list(Long courseId) {
        requireCourse(courseId);
        return modules.findByCourseIdOrderBySortOrderAscIdAsc(courseId).stream()
                .map(AdminModuleResponse::from)
                .toList();
    }

    @Transactional
    public AdminModuleResponse create(Long courseId, AdminModuleRequest request) {
        requireCourse(courseId);
        CourseModule module = CourseModule.create(courseId, request.title(), request.contentMd(), request.sortOrder());
        return AdminModuleResponse.from(modules.saveAndFlush(module));
    }

    @Transactional
    public AdminModuleResponse update(Long id, AdminModuleRequest request) {
        CourseModule module = modules.findById(id).orElseThrow(ModuleNotFoundException::new);
        module.update(request.title(), request.contentMd(), request.sortOrder());
        return AdminModuleResponse.from(modules.saveAndFlush(module));
    }

    // Các bài của module chỉ bị bỏ gán (ON DELETE SET NULL của database), không bị xóa.
    @Transactional
    public void delete(Long id) {
        CourseModule module = modules.findById(id).orElseThrow(ModuleNotFoundException::new);
        modules.delete(module);
    }

    private void requireCourse(Long courseId) {
        if (!courses.existsById(courseId)) {
            throw new CourseNotFoundException();
        }
    }
}
