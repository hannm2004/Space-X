package vn.spacex.payment;

import java.util.Map;
import java.util.Optional;

// Dùng khi chưa có mã VNPay sandbox: máy dev và CI chạy được, còn thanh toán chuyển khoản VietQR không bị ảnh hưởng.
public class DisabledPaymentGateway implements PaymentGateway {

    @Override
    public boolean enabled() {
        return false;
    }

    @Override
    public String createPaymentUrl(GatewayPaymentRequest request) {
        throw new PaymentGatewayUnavailableException();
    }

    @Override
    public Optional<GatewayNotification> parseNotification(Map<String, String> params) {
        return Optional.empty();
    }
}
