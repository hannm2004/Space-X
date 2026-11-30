package vn.spacex.course;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminCategoryService {

    private final CategoryRepository categories;

    public AdminCategoryService(CategoryRepository categories) {
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public List<AdminCategoryResponse> findAll() {
        Map<Long, Long> counts = categories.countCoursesByCategory().stream()
                .collect(Collectors.toMap(CategoryCourseCount::getCategoryId, CategoryCourseCount::getTotal));
        return categories.findAllByOrderBySortOrderAscIdAsc().stream()
                .map(category -> AdminCategoryResponse.of(category, counts.getOrDefault(category.getId(), 0L)))
                .toList();
    }

    @Transactional
    public AdminCategoryResponse create(AdminCategoryRequest request) {
        if (categories.existsBySlug(request.slug())) {
            throw CategoryActionNotAllowedException.duplicateSlug();
        }
        Category category = Category.create(request.slug(), request.name(), request.sortOrder());
        return AdminCategoryResponse.of(persist(category), 0);
    }

    @Transactional
    public AdminCategoryResponse update(Long id, AdminCategoryRequest request) {
        Category category = categories.findById(id).orElseThrow(CategoryNotFoundException::new);
        if (categories.existsBySlugAndIdNot(request.slug(), id)) {
            throw CategoryActionNotAllowedException.duplicateSlug();
        }
        category.update(request.slug(), request.name(), request.sortOrder());
        return AdminCategoryResponse.of(persist(category), categories.countCourses(id));
    }

    @Transactional
    public void delete(Long id) {
        Category category = categories.findById(id).orElseThrow(CategoryNotFoundException::new);
        if (categories.countCourses(id) > 0) {
            throw CategoryActionNotAllowedException.hasCourses();
        }
        categories.delete(category);
        try {
            // flush để khóa ngoại báo lỗi ngay tại đây: có khóa vừa được chuyển vào nhóm này.
            categories.flush();
        } catch (DataIntegrityViolationException e) {
            throw CategoryActionNotAllowedException.hasCourses();
        }
    }

    private Category persist(Category category) {
        try {
            return categories.saveAndFlush(category);
        } catch (DataIntegrityViolationException e) {
            // Slug vừa bị nhóm khác lấy giữa lúc kiểm tra và lúc lưu; chỉ mục UNIQUE là chốt cuối.
            throw CategoryActionNotAllowedException.duplicateSlug();
        }
    }
}
