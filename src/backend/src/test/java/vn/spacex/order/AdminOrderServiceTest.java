package vn.spacex.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.payment.PaymentEventRepository;
import vn.spacex.payment.PaymentMethod;
import vn.spacex.payment.PaymentRepository;
import vn.spacex.user.UserRepository;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Chỉ kiểm sự kiện "đơn đã thanh toán" (thư xác nhận): các luồng xác nhận và hoàn tiền còn lại do test tích hợp phủ.
@ExtendWith(MockitoExtension.class)
class AdminOrderServiceTest {

    private static final Instant BAY_GIO = Instant.parse("2026-12-06T08:00:00Z");

    @Mock
    private CourseOrderRepository orderRepository;
    @Mock
    private PaymentRepository paymentRepository;
    @Mock
    private PaymentEventRepository paymentEventRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ApplicationEventPublisher events;

    private AdminOrderService service() {
        return new AdminOrderService(orderRepository, paymentRepository, paymentEventRepository, enrollmentRepository,
                userRepository, Clock.fixed(BAY_GIO, ZoneOffset.UTC), events);
    }

    private CourseOrder donChoThanhToan() {
        CourseOrder order = CourseOrder.create("SXABCDEFGH", 7L, 3L, 299_000, LocalDateTime.of(2026, 12, 6, 7, 0));
        ReflectionTestUtils.setField(order, "id", 11L);
        when(orderRepository.findForUpdate(11L)).thenReturn(Optional.of(order));
        return order;
    }

    @Test
    void xacNhanXongThiPhatSuKienDonDaThanhToanDeGuiThu() {
        donChoThanhToan();
        when(paymentRepository.existsByMethodAndReference(PaymentMethod.VIETQR, "FT123")).thenReturn(false);
        when(orderRepository.findAdminRow(any())).thenReturn(Optional.empty());

        // findAdminRow rỗng làm service ném OrderNotFound ở cuối; sự kiện phải được phát trước bước đọc lại để trả về.
        assertThatThrownBy(() -> service().confirm(1L, 11L, "FT123")).isInstanceOf(OrderNotFoundException.class);

        verify(events).publishEvent(new OrderPaidEvent("SXABCDEFGH", 7L, 3L));
    }

    @Test
    void maThamChieuTrungThiKhongPhatSuKien() {
        donChoThanhToan();
        when(paymentRepository.existsByMethodAndReference(PaymentMethod.VIETQR, "FT123")).thenReturn(true);

        assertThatThrownBy(() -> service().confirm(1L, 11L, "FT123")).isInstanceOf(OrderConflictException.class);

        verify(events, never()).publishEvent(any(Object.class));
    }
}
