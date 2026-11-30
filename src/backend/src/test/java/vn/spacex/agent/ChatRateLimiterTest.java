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
    private final ChatRateLimiter limiter = new ChatRateLimiter(2, 3, clock);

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

    @Test
    void gioiHanPhaiLaSoDuong() {
        assertThatThrownBy(() -> new ChatRateLimiter(0, 1, clock)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new ChatRateLimiter(1, 0, clock)).isInstanceOf(IllegalArgumentException.class);
    }
}
