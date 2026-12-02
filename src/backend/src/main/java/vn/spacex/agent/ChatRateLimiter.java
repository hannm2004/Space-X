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

// Giới hạn số câu hỏi chatbot trong một giờ trượt, theo phiên trình duyệt, theo địa chỉ IP và trên cả hệ thống: khung
// chat công khai và mỗi câu tốn hạn mức của nhà cung cấp AI. Địa chỉ IP vẫn có thể bị né (nhiều địa chỉ thật, hoặc cấu
// hình proxy sai), nên tổng số câu của cả hệ thống là chốt chặn cuối cùng. Bộ đếm trong bộ nhớ như giới hạn đăng nhập
// (một bản chạy duy nhất).
@Component
public class ChatRateLimiter {

    private static final int MAX_TRACKED_KEYS = 10_000;
    private static final Duration WINDOW = Duration.ofHours(1);

    private final int maxPerSession;
    private final int maxPerIp;
    private final int maxGlobal;
    private final Clock clock;

    // Sắp theo lần dùng gần nhất: đầy thì bỏ mục lâu không đụng tới.
    private final Map<String, Deque<Instant>> requests = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Deque<Instant>> eldest) {
            return size() > MAX_TRACKED_KEYS;
        }
    };

    // Tách khỏi bản đồ trên để không bao giờ bị đẩy ra khi đầy.
    private final Deque<Instant> all = new ArrayDeque<>();

    public ChatRateLimiter(@Value("${app.chat.limit-per-session}") int maxPerSession,
                           @Value("${app.chat.limit-per-ip}") int maxPerIp,
                           @Value("${app.chat.limit-global}") int maxGlobal,
                           Clock clock) {
        if (maxPerSession < 1 || maxPerIp < 1 || maxGlobal < 1) {
            throw new IllegalArgumentException("Giới hạn chatbot (app.chat.*) phải là số dương");
        }
        this.maxPerSession = maxPerSession;
        this.maxPerIp = maxPerIp;
        this.maxGlobal = maxGlobal;
        this.clock = clock;
    }

    // Tính ngay trước khi gọi AI; lần bị từ chối không được tính nên hết cửa sổ là hỏi được lại. sessionId là null khi
    // người hỏi chưa có phiên (khách): lúc đó chỉ tính theo địa chỉ và cả hệ thống, không ép tạo phiên chỉ để đếm.
    public synchronized void acquire(String sessionId, String ip) {
        Instant now = clock.instant();
        Deque<Instant> bySession = sessionId == null ? null : recent("session:" + sessionId, now);
        Deque<Instant> byIp = recent("ip:" + ip, now);
        expire(all, now);
        Duration sessionWait = bySession == null ? Duration.ZERO : waitFor(bySession, maxPerSession, now);
        Duration ipWait = waitFor(byIp, maxPerIp, now);
        Duration globalWait = waitFor(all, maxGlobal, now);
        Duration ownWait = sessionWait.compareTo(ipWait) >= 0 ? sessionWait : ipWait;
        Duration wait = ownWait.compareTo(globalWait) >= 0 ? ownWait : globalWait;
        if (wait.isPositive()) {
            throw new TooManyChatRequestsException(wait, globalWait.compareTo(ownWait) > 0);
        }
        if (bySession != null) {
            bySession.addLast(now);
        }
        byIp.addLast(now);
        all.addLast(now);
    }

    private Deque<Instant> recent(String key, Instant now) {
        Deque<Instant> times = requests.computeIfAbsent(key, ignored -> new ArrayDeque<>());
        expire(times, now);
        return times;
    }

    private static void expire(Deque<Instant> times, Instant now) {
        Instant expired = now.minus(WINDOW);
        while (!times.isEmpty() && !times.peekFirst().isAfter(expired)) {
            times.pollFirst();
        }
    }

    private Duration waitFor(Deque<Instant> times, int max, Instant now) {
        return times.size() < max ? Duration.ZERO : Duration.between(now, times.peekFirst().plus(WINDOW));
    }
}
