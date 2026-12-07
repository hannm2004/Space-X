package vn.spacex.lesson;

// Module cho Admin sửa: có mô tả. Trang công khai chỉ dùng ModuleSummaryResponse (tên và thứ tự).
public record AdminModuleResponse(Long id, Long courseId, String title, String contentMd, int sortOrder) {

    static AdminModuleResponse from(CourseModule module) {
        return new AdminModuleResponse(module.getId(), module.getCourseId(), module.getTitle(), module.getContentMd(),
                module.getSortOrder());
    }
}
