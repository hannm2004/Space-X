package vn.spacex.course;

// 409 với câu cố định, không chứa dữ liệu người gửi.
public class CategoryActionNotAllowedException extends RuntimeException {

    private CategoryActionNotAllowedException(String message) {
        super(message);
    }

    static CategoryActionNotAllowedException duplicateSlug() {
        return new CategoryActionNotAllowedException("Slug nhóm đã tồn tại");
    }

    static CategoryActionNotAllowedException hasCourses() {
        return new CategoryActionNotAllowedException("Không xóa được nhóm còn khóa học");
    }

    static CategoryActionNotAllowedException noCategory() {
        return new CategoryActionNotAllowedException("Chưa có nhóm chương trình nào, hãy tạo nhóm trước");
    }
}
