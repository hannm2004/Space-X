package vn.spacex.course;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record AdminCategoryRequest(
        @NotBlank(message = "Slug không được để trống")
        @Size(max = 100, message = "Slug tối đa 100 ký tự")
        @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*",
                message = "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang giữa các từ")
        String slug,

        @NotBlank(message = "Tên nhóm không được để trống")
        @Size(max = 150, message = "Tên nhóm tối đa 150 ký tự")
        String name,

        @NotNull(message = "Thứ tự không được để trống")
        @PositiveOrZero(message = "Thứ tự không được âm")
        Integer sortOrder) {

    public AdminCategoryRequest {
        slug = slug == null ? null : slug.trim();
        name = name == null ? null : name.trim();
    }
}
