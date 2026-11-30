package vn.spacex.order;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.common.api.PageResponse;

@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final AdminOrderService adminOrderService;

    public AdminOrderController(AdminOrderService adminOrderService) {
        this.adminOrderService = adminOrderService;
    }

    @GetMapping
    PageResponse<AdminOrderResponse> list(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(defaultValue = "false") boolean needsRefund,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return adminOrderService.list(status, q, needsRefund, page, size);
    }

    // Admin xác nhận đã thấy tiền chuyển khoản. Số tiền lấy từ đơn, không nhận từ trình duyệt.
    @PostMapping("/{id}/confirm")
    AdminOrderResponse confirm(@AuthenticationPrincipal AppUserDetails me, @PathVariable Long id,
                               @Valid @RequestBody ConfirmPaymentRequest request) {
        return adminOrderService.confirm(me.id(), id, request.reference());
    }

    // Admin đã chuyển tiền trả lại người mua.
    @PostMapping("/{id}/refund")
    AdminOrderResponse refund(@AuthenticationPrincipal AppUserDetails me, @PathVariable Long id,
                              @Valid @RequestBody RefundRequest request) {
        return adminOrderService.refund(me.id(), id, request.reference());
    }
}
