package vn.spacex.knowledge;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

// Cùng ví dụ với headingId.test.ts ở giao diện: hai bên phải ra cùng id thì liên kết trích dẫn mới tới đúng mục.
class HeadingAnchorsTest {

    @Test
    void boDauChuThuongNoiBangGachNgangCoTienToMuc() {
        assertThat(HeadingAnchors.of("Chuyển khoản và xác nhận")).isEqualTo("muc-chuyen-khoan-va-xac-nhan");
        assertThat(HeadingAnchors.of("Đơn hàng hết hạn")).isEqualTo("muc-don-hang-het-han");
        assertThat(HeadingAnchors.of("  Mạng LAN (cục bộ) — 2026!  ")).isEqualTo("muc-mang-lan-cuc-bo-2026");
        assertThat(HeadingAnchors.of("**Đậm** và `mã`")).isEqualTo("muc-dam-va-ma");
        assertThat(HeadingAnchors.of("???")).isEqualTo("muc");
    }
}
