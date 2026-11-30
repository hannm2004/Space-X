package vn.spacex.agent;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.Map;

// Giới hạn số câu hỏi chatbot trong một giờ trượt, theo phiên trình duyệt và theo địa chỉ IP: khung chat công khai và
// mỗi câu tốn hạn mức của nhà cung cấp AI. Bộ đếm trong bộ nhớ như giới hạn đăng nhập (một bản chạy duy nhất).
@Component
public class ChatRateLimiter {

    private static final int MAX_TRACKED_KEYS = 10_000;
    private static final Duration WINDOW = Duration.ofHours(1);

    private final int maxPerSession;
    private final int maxPerIp;
    private final Clock clock;

    // Sắp theo lần dùng gần nhất: đầy thì bỏ mục lâu không đụng tới.
    private final Map<String, Deque<Instant>> requests = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Deque<Instant>> eldest) {
            return size() > MAX_TRACKED_KEYS;
        }
    };

    public ChatRateLimiter(@Value("${app.chat.limit-per-session}") int maxPerSession,
                           @Value("${app.chat.limit-per-ip}") int maxPerIp,
                           Clock clock) {
        if (maxPerSession < 1 || maxPerIp < 1) {
            throw new IllegalArgumentException("Giới hạn chatbot (app.chat.*) phải là số dương");
        }
        this.maxPerSession = maxPerSession;
        this.maxPerIp = maxPerIp;
        this.clock = clock;
    }

    // Tính ngay trước khi gọi AI; lần bị từ chối không được tính nên hết cửa sổ là hỏi được lại.
    public synchronized void acquire(String sessionId, String ip) {
        Instant now = clock.instant();
        Deque<Instant> bySession = recent("session:" + sessionId, now);
        Deque<Instant> byIp = recent("ip:" + ip, now);
        Duration sessionWait = waitFor(bySession, maxPerSession, now);
        Duration ipWait = waitFor(byIp, maxPerIp, now);
        Duration wait = sessionWait.compareTo(ipWait) >= 0 ? sessionWait : ipWait;
        if (wait.isPositive()) {
            throw new TooManyChatRequestsException(wait);
        }
        bySession.addLast(now);
        byIp.addLast(now);
    }

    private Deque<Instant> recent(String key, Instant now) {
        Deque<Instant> times = requests.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        Instant expired = now.minus(WINDOW);
        while (!times.isEmpty() && !times.peekFirst().isAfter(expired)) {
            times.pollFirst();
        }
        return times;
    }

    private Duration waitFor(Deque<Instant> times, int max, Instant now) {
        return times.size() < max ? Duration.ZERO : Duration.between(now, times.peekFirst().plus(WINDOW));
    }
}
