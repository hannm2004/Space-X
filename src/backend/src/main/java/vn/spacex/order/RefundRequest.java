package vn.spacex.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// reference: mã giao dịch chuyển tiền trả lại, để đối chiếu sao kê. Số tiền lấy từ đơn.
public record RefundRequest(
        @NotBlank(message = "Mã giao dịch hoàn tiền không được để trống")
        @Size(max = 100, message = "Mã giao dịch tối đa 100 ký tự")
        String reference) {
}
