package vn.spacex.agent;

import java.time.Duration;

public class TooManyChatRequestsException extends RuntimeException {

    private final Duration retryAfter;
    private final boolean systemWide;

    public TooManyChatRequestsException(Duration retryAfter) {
        this(retryAfter, false);
    }

    // systemWide: người hỏi chưa quá giới hạn của riêng mình, nhưng cả hệ thống đã hết lượt trong giờ này.
    public TooManyChatRequestsException(Duration retryAfter, boolean systemWide) {
        this.retryAfter = retryAfter;
        this.systemWide = systemWide;
    }

    public Duration retryAfter() {
        return retryAfter;
    }

    public boolean systemWide() {
        return systemWide;
    }
}
