package vn.spacex.lesson;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

// Dùng cho cả tạo và sửa. Khóa của module lấy từ đường dẫn khi tạo, không nằm trong nội dung gửi lên.
public record AdminModuleRequest(
        @NotBlank(message = "Tên module không được để trống")
        @Size(max = 200, message = "Tên module tối đa 200 ký tự")
        String title,

        @Size(max = 5000, message = "Mô tả module tối đa 5000 ký tự")
        String contentMd,

        @NotNull(message = "Thứ tự không được để trống")
        @PositiveOrZero(message = "Thứ tự không được âm")
        Integer sortOrder) {

    public AdminModuleRequest {
        title = title == null ? null : title.trim();
    }
}
