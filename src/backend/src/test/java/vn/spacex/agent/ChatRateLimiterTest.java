package vn.spacex.agent;

import org.junit.jupiter.api.Test;
import vn.spacex.support.MutableClock;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ChatRateLimiterTest {

    private final MutableClock clock = new MutableClock(Instant.parse("2026-11-29T00:00:00Z"));
    // Mỗi phiên 2 câu, mỗi địa chỉ 3 câu, cả hệ thống 100 câu mỗi giờ.
    private final ChatRateLimiter limiter = new ChatRateLimiter(2, 3, 100, clock);

    @Test
    void quaGioiHanCuaPhienThiBiTuChoiKemThoiGianCho() {
        limiter.acquire("phien-a", "1.1.1.1");
        clock.advance(Duration.ofMinutes(10));
        limiter.acquire("phien-a", "2.2.2.2");

        assertThatThrownBy(() -> limiter.acquire("phien-a", "3.3.3.3"))
                .isInstanceOfSatisfying(TooManyChatRequestsException.class,
                        e -> assertThat(e.retryAfter()).isEqualTo(Duration.ofMinutes(50)));
    }

    // Đổi phiên (xóa cookie) không né được giới hạn theo địa chỉ.
    @Test
    void doiPhienVanBiChanTheoDiaChi() {
        limiter.acquire("a", "1.1.1.1");
        limiter.acquire("b", "1.1.1.1");
        limiter.acquire("c", "1.1.1.1");

        assertThatThrownBy(() -> limiter.acquire("d", "1.1.1.1")).isInstanceOf(TooManyChatRequestsException.class);
        assertThatCode(() -> limiter.acquire("d", "9.9.9.9")).doesNotThrowAnyException();
    }

    @Test
    void hetCuaSoMotGioThiHoiDuocLaiVaLanBiTuChoiKhongDuocTinh() {
        limiter.acquire("a", "1.1.1.1");
        limiter.acquire("a", "1.1.1.1");
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> limiter.acquire("a", "1.1.1.1"))
                    .isInstanceOf(TooManyChatRequestsException.class);
        }

        clock.advance(Duration.ofHours(1));

        assertThatCode(() -> limiter.acquire("a", "1.1.1.1")).doesNotThrowAnyException();
    }

    // Địa chỉ giả được thì bộ đếm theo địa chỉ không đủ: tổng số câu của cả hệ thống mới là chốt chặn hạn mức AI.
    @Test
    void quaTranCuaCaHeThongThiMoiNguoiDeuBiTuChoi() {
        ChatRateLimiter nho = new ChatRateLimiter(5, 5, 3, clock);
        nho.acquire("a", "1.1.1.1");
        nho.acquire("b", "2.2.2.2");
        nho.acquire("c", "3.3.3.3");
        clock.advance(Duration.ofMinutes(20));

        assertThatThrownBy(() -> nho.acquire("d", "4.4.4.4"))
                .isInstanceOfSatisfying(TooManyChatRequestsException.class, e -> {
                    assertThat(e.systemWide()).isTrue();
                    assertThat(e.retryAfter()).isEqualTo(Duration.ofMinutes(40));
                });
    }

    @Test
    void quaGioiHanCuaMotNguoiThiKhongPhaiLaLoiCaHeThong() {
        limiter.acquire("a", "1.1.1.1");
        limiter.acquire("b", "1.1.1.1");
        limiter.acquire("c", "1.1.1.1");

        assertThatThrownBy(() -> limiter.acquire("d", "1.1.1.1"))
                .isInstanceOfSatisfying(TooManyChatRequestsException.class,
                        e -> assertThat(e.systemWide()).isFalse());
    }

    @Test
    void lanBiTuChoiKhongTinhVaoTranCaHeThongVaHetCuaSoThiHoiDuocLai() {
        ChatRateLimiter nho = new ChatRateLimiter(5, 5, 2, clock);
        nho.acquire("a", "1.1.1.1");
        nho.acquire("b", "2.2.2.2");
        for (int i = 0; i < 4; i++) {
            assertThatThrownBy(() -> nho.acquire("c", "3.3.3.3")).isInstanceOf(TooManyChatRequestsException.class);
        }

        clock.advance(Duration.ofHours(1));

        assertThatCode(() -> nho.acquire("c", "3.3.3.3")).doesNotThrowAnyException();
        assertThatCode(() -> nho.acquire("d", "4.4.4.4")).doesNotThrowAnyException();
    }

    // Khách chưa có phiên thì không có khóa phiên: chỉ bị tính theo địa chỉ và cả hệ thống.
    @Test
    void khongCoPhienThiChiTinhTheoDiaChiVaCaHeThong() {
        limiter.acquire(null, "1.1.1.1");
        limiter.acquire(null, "1.1.1.1");
        limiter.acquire(null, "1.1.1.1");

        assertThatThrownBy(() -> limiter.acquire(null, "1.1.1.1")).isInstanceOf(TooManyChatRequestsException.class);
        assertThatCode(() -> limiter.acquire(null, "2.2.2.2")).doesNotThrowAnyException();
    }

    @Test
    void gioiHanPhaiLaSoDuong() {
        assertThatThrownBy(() -> new ChatRateLimiter(0, 1, 1, clock)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new ChatRateLimiter(1, 0, 1, clock)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new ChatRateLimiter(1, 1, 0, clock)).isInstanceOf(IllegalArgumentException.class);
    }
}
