package vn.spacex.order;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.auth.AppUserDetails;

import java.net.URI;
import java.util.List;

// Đơn của người đang đăng nhập (SecurityConfig đòi đăng nhập cho mọi "/api/**" còn lại).
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // 201 khi tạo đơn mới, 200 khi trả lại đơn đang chờ.
    @PostMapping
    ResponseEntity<OrderResponse> place(@AuthenticationPrincipal AppUserDetails me,
                                        @Valid @RequestBody CreateOrderRequest request) {
        OrderService.Placed placed = orderService.place(me.id(), request.courseId());
        if (placed.created()) {
            return ResponseEntity.created(URI.create("/api/orders/" + placed.order().code())).body(placed.order());
        }
        return ResponseEntity.ok(placed.order());
    }

    @GetMapping
    List<OrderResponse> mine(@AuthenticationPrincipal AppUserDetails me) {
        return orderService.listMine(me.id());
    }

    @GetMapping("/{code}")
    OrderResponse one(@AuthenticationPrincipal AppUserDetails me, @PathVariable String code) {
        return orderService.getMine(me.id(), code);
    }
}
