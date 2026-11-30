package vn.spacex.course;

public record AdminCategoryResponse(Long id, String slug, String name, int sortOrder, long courseCount) {

    static AdminCategoryResponse of(Category category, long courseCount) {
        return new AdminCategoryResponse(category.getId(), category.getSlug(), category.getName(),
                category.getSortOrder(), courseCount);
    }
}
