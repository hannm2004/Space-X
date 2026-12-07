package vn.spacex.lesson;

// Đề cương công khai: chỉ tên và thứ tự module (khách được xem đề cương, không cần mô tả).
public record ModuleSummaryResponse(Long id, String title, int sortOrder) {

    public static ModuleSummaryResponse from(CourseModule module) {
        return new ModuleSummaryResponse(module.getId(), module.getTitle(), module.getSortOrder());
    }
}
