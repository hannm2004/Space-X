package vn.spacex.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Admin nhập mã giao dịch trên sao kê: lưu làm bằng chứng và không cho dùng một giao dịch để xác nhận hai đơn.
public record ConfirmPaymentRequest(
        @NotBlank(message = "Chưa nhập mã giao dịch")
        @Size(max = 100, message = "Mã giao dịch tối đa 100 ký tự")
        String reference) {
}
