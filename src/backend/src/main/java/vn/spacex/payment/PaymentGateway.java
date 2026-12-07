package vn.spacex.payment;

import java.util.Map;
import java.util.Optional;

// Cổng thanh toán trực tuyến. Mọi thứ đặc thù của nhà cung cấp (cách ký, tên tham số) nằm sau interface này; phần còn lại
// của ứng dụng chỉ biết "tạo đường dẫn trả tiền" và "đọc thông báo đã được xác thực".
public interface PaymentGateway {

    // false khi chưa cấu hình mã sandbox: giao diện ẩn nút, API từ chối tạo đường dẫn.
    boolean enabled();

    // Ném PaymentGatewayUnavailableException khi cổng đang tắt.
    String createPaymentUrl(GatewayPaymentRequest request);

    // Rỗng nghĩa là thông báo không đáng tin (sai chữ ký, sai mã cửa hàng, thiếu hay sai định dạng trường). Người gọi không
    // được đổi trạng thái đơn khi nhận về rỗng.
    Optional<GatewayNotification> parseNotification(Map<String, String> params);
}
