package vn.spacex.order;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

// Đơn lưu giờ UTC trong cột DATETIME và trả ra API có hậu tố Z, để trình duyệt đổi đúng sang giờ người xem.
final class OrderTimes {

    private OrderTimes() {
    }

    // Cắt đến micro giây vì DATETIME(6) chỉ giữ được đến đó.
    static LocalDateTime now(Clock clock) {
        return LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);
    }

    static Instant toInstant(LocalDateTime utc) {
        return utc == null ? null : utc.toInstant(ZoneOffset.UTC);
    }
}
