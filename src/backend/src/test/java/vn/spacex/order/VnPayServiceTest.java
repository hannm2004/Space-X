package vn.spacex.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.context.ApplicationEventPublisher;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.enrollment.EnrollmentStatus;
import vn.spacex.payment.DisabledPaymentGateway;
import vn.spacex.payment.GatewayNotification;
import vn.spacex.payment.GatewayPaymentRequest;
import vn.spacex.payment.Payment;
import vn.spacex.payment.PaymentEvent;
import vn.spacex.payment.PaymentEventRepository;
import vn.spacex.payment.PaymentGateway;
import vn.spacex.payment.PaymentGatewayUnavailableException;
import vn.spacex.payment.PaymentMethod;
import vn.spacex.payment.PaymentRepository;
import vn.spacex.user.UserRepository;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Cổng thanh toán là bản giả: không gọi VNPay thật. Chữ ký và định dạng thông báo đã có VnPayGatewayTest; ở đây chỉ kiểm
// luật đổi trạng thái đơn khi nhận thông báo (IPN).
@ExtendWith(MockitoExtension.class)
class VnPayServiceTest {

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

    // Bản giả: trả đúng thông báo đã định sẵn (hoặc rỗng, như khi sai chữ ký).
    private static PaymentGateway gatewayTraVe(GatewayNotification notification) {
        return new PaymentGateway() {
            @Override
            public boolean enabled() {
                return true;
            }

            @Override
            public String createPaymentUrl(GatewayPaymentRequest request) {
                return "https://pay.test/?ref=" + request.orderCode() + "&amount=" + request.amountVnd();
            }

            @Override
            public Optional<GatewayNotification> parseNotification(Map<String, String> params) {
                return Optional.ofNullable(notification);
            }
        };
    }

    private VnPayService service(PaymentGateway gateway) {
        return new VnPayService(orderRepository, paymentRepository, paymentEventRepository, enrollmentRepository,
                userRepository, gateway, Clock.fixed(BAY_GIO, ZoneOffset.UTC), events);
    }

    private CourseOrder don() {
        CourseOrder order = CourseOrder.create("SXABCDEFGH", 7L, 3L, 299_000, LocalDateTime.of(2026, 12, 6, 7, 0));
        // Id do MySQL cấp khi lưu; ở đây đặt tay vì không có database.
        ReflectionTestUtils.setField(order, "id", 11L);
        return order;
    }

    private CourseOrder donDangCho() {
        CourseOrder order = don();
        when(orderRepository.findForUpdateByCode("SXABCDEFGH")).thenReturn(Optional.of(order));
        return order;
    }

    private static GatewayNotification thanhCong(long amount) {
        return new GatewayNotification("SXABCDEFGH", amount, "14000001", true);
    }

    @Test
    void thongBaoDungChuKyDungSoTienThiDonThanhPaidVaCapQuyenHoc() {
        CourseOrder order = donDangCho();
        when(paymentRepository.existsByMethodAndReference(PaymentMethod.VNPAY, "14000001")).thenReturn(false);

        VnPayService.IpnResult result = service(gatewayTraVe(thanhCong(299_000))).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("00");
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
        verify(enrollmentRepository).grantFromOrder(7L, 3L);
        verify(events).publishEvent(new OrderPaidEvent("SXABCDEFGH", 7L, 3L));
        ArgumentCaptor<Payment> payment = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(payment.capture());
        assertThat(payment.getValue()).extracting("method", "amountVnd", "reference", "needsRefund")
                .containsExactly(PaymentMethod.VNPAY, 299_000L, "14000001", false);
    }

    @Test
    void thongBaoSaiChuKyKhongDoiGiVaTraMaBaMuoiBay() {
        VnPayService.IpnResult result = service(gatewayTraVe(null)).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("97");
        verify(orderRepository, never()).findForUpdateByCode(any());
        verify(paymentRepository, never()).saveAndFlush(any());
        verify(events, never()).publishEvent(any(Object.class));
    }

    @Test
    void saiSoTienThiDonGiuNguyenVaGhiNhatKy() {
        CourseOrder order = donDangCho();

        VnPayService.IpnResult result = service(gatewayTraVe(thanhCong(1_000))).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("04");
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
        verify(paymentRepository, never()).saveAndFlush(any());
        verify(enrollmentRepository, never()).grantFromOrder(any(Long.class), any(Long.class));
        verify(paymentEventRepository).save(any(PaymentEvent.class));
    }

    @Test
    void khongCoDonThiTraMaKhongMotVaGhiNhatKy() {
        when(orderRepository.findForUpdateByCode("SXABCDEFGH")).thenReturn(Optional.empty());

        VnPayService.IpnResult result = service(gatewayTraVe(thanhCong(299_000))).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("01");
        verify(paymentEventRepository).save(any(PaymentEvent.class));
        verify(paymentRepository, never()).saveAndFlush(any());
    }

    @Test
    void giaoDichThatBaiKhongDoiTrangThaiDon() {
        CourseOrder order = donDangCho();
        GatewayNotification thatBai = new GatewayNotification("SXABCDEFGH", 299_000, "14000002", false);

        VnPayService.IpnResult result = service(gatewayTraVe(thatBai)).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("00");
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
        verify(paymentRepository, never()).saveAndFlush(any());
        verify(paymentEventRepository).save(any(PaymentEvent.class));
    }

    @Test
    void thongBaoLapKhiDonDaPaidChiTinhMotLan() {
        CourseOrder order = donDangCho();
        order.markPaid(LocalDateTime.of(2026, 12, 6, 7, 30));

        VnPayService.IpnResult result = service(gatewayTraVe(thanhCong(299_000))).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("02");
        verify(paymentRepository, never()).saveAndFlush(any());
        verify(events, never()).publishEvent(any(Object.class));
    }

    @Test
    void maGiaoDichDaGhiThiKhongGhiLanNua() {
        donDangCho();
        when(paymentRepository.existsByMethodAndReference(PaymentMethod.VNPAY, "14000001")).thenReturn(true);

        VnPayService.IpnResult result = service(gatewayTraVe(thanhCong(299_000))).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("02");
        verify(paymentRepository, never()).saveAndFlush(any());
    }

    @Test
    void donDaHetHanVanNhanTienVeMuon() {
        CourseOrder order = donDangCho();
        // Trạng thái EXPIRED do OrderExpiryJob đặt sau 24 giờ.
        ReflectionTestUtils.setField(order, "status", OrderStatus.EXPIRED);
        when(paymentRepository.existsByMethodAndReference(PaymentMethod.VNPAY, "14000001")).thenReturn(false);

        VnPayService.IpnResult result = service(gatewayTraVe(thanhCong(299_000))).handleIpn(Map.of());

        assertThat(result.rspCode()).isEqualTo("00");
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PAID);
    }

    @Test
    void daCoQuyenHocThiKhoanTraThemVaoDanhSachCanHoan() {
        donDangCho();
        when(paymentRepository.existsByMethodAndReference(PaymentMethod.VNPAY, "14000001")).thenReturn(false);
        when(enrollmentRepository.existsByUserIdAndCourseIdAndStatus(7L, 3L, EnrollmentStatus.ACTIVE)).thenReturn(true);

        service(gatewayTraVe(thanhCong(299_000))).handleIpn(Map.of());

        ArgumentCaptor<Payment> payment = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(payment.capture());
        assertThat(payment.getValue()).extracting("needsRefund").isEqualTo(true);
    }

    @Test
    void taoDuongDanTraTienChoDonDangChoCuaChinhMinh() {
        CourseOrder order = don();
        when(orderRepository.findViewByUserIdAndCode(7L, "SXABCDEFGH"))
                .thenReturn(Optional.of(new OrderView(order, "python-co-ban", "Python cơ bản")));

        String url = service(gatewayTraVe(null)).createPaymentUrl(7L, "SXABCDEFGH", "203.0.113.9");

        // Số tiền lấy từ đơn đã chốt ở server.
        assertThat(url).isEqualTo("https://pay.test/?ref=SXABCDEFGH&amount=299000");
    }

    @Test
    void donCuaNguoiKhacHoacKhongTonTaiCungMotLoi() {
        when(orderRepository.findViewByUserIdAndCode(8L, "SXABCDEFGH")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service(gatewayTraVe(null)).createPaymentUrl(8L, "SXABCDEFGH", "203.0.113.9"))
                .isInstanceOf(OrderNotFoundException.class);
    }

    @Test
    void donKhongConChoThanhToanThiKhongTaoDuongDan() {
        CourseOrder order = don();
        order.markPaid(LocalDateTime.of(2026, 12, 6, 7, 30));
        when(orderRepository.findViewByUserIdAndCode(7L, "SXABCDEFGH"))
                .thenReturn(Optional.of(new OrderView(order, "python-co-ban", "Python cơ bản")));

        assertThatThrownBy(() -> service(gatewayTraVe(null)).createPaymentUrl(7L, "SXABCDEFGH", "203.0.113.9"))
                .isInstanceOf(OrderConflictException.class);
    }

    @Test
    void congTatThiKhongTaoDuongDanVaKhongNhanThongBao() {
        VnPayService tat = service(new DisabledPaymentGateway());

        assertThat(tat.enabled()).isFalse();
        assertThatThrownBy(() -> tat.createPaymentUrl(7L, "SXABCDEFGH", "203.0.113.9"))
                .isInstanceOf(PaymentGatewayUnavailableException.class);
        assertThat(tat.handleIpn(Map.of()).rspCode()).isEqualTo("97");
    }
}
