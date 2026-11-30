package vn.spacex.order;

import org.junit.jupiter.api.Test;

import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class OrderCodeGeneratorTest {

    private final OrderCodeGenerator generator = new OrderCodeGenerator();

    // Người mua gõ mã này vào nội dung chuyển khoản nên bỏ các ký tự dễ nhầm: I, O, 0, 1.
    @Test
    void maDonNganVietHoaKhongCoKyTuDeNham() {
        for (int i = 0; i < 500; i++) {
            assertThat(generator.next()).matches("SX[A-HJ-NP-Z2-9]{8}");
        }
    }

    @Test
    void maDonKhacNhauGiuaCacLanSinh() {
        assertThat(IntStream.range(0, 1000).mapToObj(i -> generator.next()).collect(Collectors.toSet()))
                .hasSize(1000);
    }
}
