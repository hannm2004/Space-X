package vn.spacex.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CourseOrderTest {

    private static final LocalDateTime TAO = LocalDateTime.of(2026, 11, 28, 8, 0);

    private static CourseOrder donMoi() {
        return CourseOrder.create("SXAB23CD45", 3, 5, 900_000, TAO);
    }

    @Test
    void donMoiDangChoThanhToanVaHetHanSau24Gio() {
        CourseOrder don = donMoi();

        assertThat(don.getStatus()).isEqualTo(OrderStatus.PENDING_PAYMENT);
        assertThat(don.getAmountVnd()).isEqualTo(900_000);
        assertThat(don.getCreatedAt()).isEqualTo(TAO);
        assertThat(don.getExpiresAt()).isEqualTo(TAO.plusHours(24));
        assertThat(don.getPaidAt()).isNull();
    }

    // Tiền về sau khi đơn hết hạn vẫn được nhận (D40).
    @ParameterizedTest
    @EnumSource(names = {"PENDING_PAYMENT", "EXPIRED"})
    void donDangChoHoacDaHetHanChuyenDuocSangDaThanhToan(OrderStatus truoc) {
        CourseOrder don = donMoi();
        ReflectionTestUtils.setField(don, "status", truoc);

        don.markPaid(TAO.plusDays(3));

        assertThat(don.getStatus()).isEqualTo(OrderStatus.PAID);
        assertThat(don.getPaidAt()).isEqualTo(TAO.plusDays(3));
    }

    @ParameterizedTest
    @EnumSource(names = {"PAID", "REFUNDED"})
    void donDaThanhToanHoacDaHoanTienKhongNhanThanhToanNua(OrderStatus truoc) {
        CourseOrder don = donMoi();
        ReflectionTestUtils.setField(don, "status", truoc);

        assertThatThrownBy(() -> don.markPaid(TAO.plusHours(1)))
                .isInstanceOf(OrderConflictException.class)
                .hasMessage("Đơn hàng không ở trạng thái xác nhận được");
        assertThat(don.getStatus()).isEqualTo(truoc);
        assertThat(don.getPaidAt()).isNull();
    }

    @Test
    void donDaThanhToanChuyenSangDaHoanTienVaGiuThoiDiemThanhToan() {
        CourseOrder don = donMoi();
        don.markPaid(TAO.plusHours(1));

        don.markRefunded();

        assertThat(don.getStatus()).isEqualTo(OrderStatus.REFUNDED);
        assertThat(don.getPaidAt()).isEqualTo(TAO.plusHours(1));
    }

    @ParameterizedTest
    @EnumSource(names = {"PENDING_PAYMENT", "EXPIRED", "REFUNDED"})
    void donChuaThanhToanHoacDaHoanThiKhongHoanDuoc(OrderStatus truoc) {
        CourseOrder don = donMoi();
        ReflectionTestUtils.setField(don, "status", truoc);

        assertThatThrownBy(don::markRefunded).isInstanceOf(OrderConflictException.class);

        assertThat(don.getStatus()).isEqualTo(truoc);
    }
}
