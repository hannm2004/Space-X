package vn.spacex.lesson;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Module (chương) gom các bài trong một khóa, dùng bảng course_modules có từ V6; lessons.module_id có từ V7. Khóa không có
// module thì bài hiển thị phẳng như trước. Xóa module không xóa bài (khóa ngoại ON DELETE SET NULL).
@Entity
@Table(name = "course_modules")
public class CourseModule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Giữ id thay vì quan hệ @ManyToOne, giống Lesson.
    @Column(name = "course_id", nullable = false, updatable = false)
    private Long courseId;

    @Column(nullable = false)
    private String title;

    @Column(name = "content_md", nullable = false)
    private String contentMd;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected CourseModule() {
    }

    static CourseModule create(Long courseId, String title, String contentMd, int sortOrder) {
        CourseModule module = new CourseModule();
        module.courseId = courseId;
        module.update(title, contentMd, sortOrder);
        return module;
    }

    // Không đổi khóa: muốn chuyển module sang khóa khác thì tạo lại, vì các bài đã gán thuộc khóa cũ.
    void update(String title, String contentMd, int sortOrder) {
        this.title = title;
        this.contentMd = contentMd == null ? "" : contentMd;
        this.sortOrder = sortOrder;
    }

    public Long getId() {
        return id;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getTitle() {
        return title;
    }

    public String getContentMd() {
        return contentMd;
    }

    public int getSortOrder() {
        return sortOrder;
    }
}
