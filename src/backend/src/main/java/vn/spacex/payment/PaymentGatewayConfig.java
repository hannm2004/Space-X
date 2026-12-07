package vn.spacex.payment;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

// Có VNPAY_TMN_CODE, VNPAY_HASH_SECRET và APP_BASE_URL thì bật VNPay sandbox; thiếu một trong ba thì tắt, không lỗi khởi động.
@Configuration
public class PaymentGatewayConfig {

    @Bean
    PaymentGateway paymentGateway(@Value("${app.vnpay.tmn-code}") String tmnCode,
                                  @Value("${app.vnpay.hash-secret}") String hashSecret,
                                  @Value("${app.vnpay.pay-url}") String payUrl,
                                  @Value("${app.base-url}") String baseUrl) {
        if (tmnCode.isBlank() || hashSecret.isBlank() || baseUrl.isBlank()) {
            return new DisabledPaymentGateway();
        }
        return new VnPayGateway(tmnCode, hashSecret, payUrl, baseUrl);
    }
}
