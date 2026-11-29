package vn.spacex.agent;

import java.time.Duration;

public class TooManyChatRequestsException extends RuntimeException {

    private final Duration retryAfter;

    public TooManyChatRequestsException(Duration retryAfter) {
        this.retryAfter = retryAfter;
    }

    public Duration retryAfter() {
        return retryAfter;
    }
}
