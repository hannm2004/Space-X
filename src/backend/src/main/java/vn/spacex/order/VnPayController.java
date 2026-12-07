package vn.spacex.order;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.common.web.ClientIpResolver;

import java.util.Map;

// Thanh toán thử nghiệm qua VNPay sandbox. Hai đường dẫn đăng nhập cần session; IPN do máy chủ VNPay gọi nên công khai
// (SecurityConfig) và được bảo vệ bằng chữ ký HMAC thay cho session.
@RestController
@RequestMapping("/api")
public class VnPayController {

    public record Options(boolean vnpay) {
    }

    public record PaymentLink(String url) {
    }

    private final VnPayService vnPayService;
    private final ClientIpResolver clientIp;

    public VnPayController(VnPayService vnPayService, ClientIpResolver clientIp) {
        this.vnPayService = vnPayService;
        this.clientIp = clientIp;
    }

    // Cho giao diện biết có nên hiện nút "Thanh toán qua VNPay".
    @GetMapping("/payments/options")
    Options options() {
        return new Options(vnPayService.enabled());
    }

    // 503 khi cổng chưa bật (GlobalExceptionHandler), 404 khi đơn không phải của mình, 409 khi đơn không còn chờ.
    @PostMapping("/orders/{code}/vnpay")
    PaymentLink pay(@AuthenticationPrincipal AppUserDetails me, @PathVariable String code,
                    HttpServletRequest request) {
        return new PaymentLink(vnPayService.createPaymentUrl(me.id(), code, clientIp.of(request)));
    }

    // VNPay gọi bằng GET với toàn bộ tham số trên query string; trả JSON {RspCode, Message}.
    @GetMapping("/payments/vnpay/ipn")
    Map<String, String> ipn(@RequestParam Map<String, String> params) {
        VnPayService.IpnResult result = vnPayService.handleIpn(params);
        return Map.of("RspCode", result.rspCode(), "Message", result.message());
    }
}
