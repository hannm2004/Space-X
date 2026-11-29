package vn.spacex.agent;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.access.Reader;
import vn.spacex.ai.AiTimeoutException;
import vn.spacex.ai.AiUnavailableException;
import vn.spacex.auth.AppUserDetails;

// Khung chat: công khai nhưng vẫn đòi CSRF (SecurityConfig) và bị giới hạn số câu. Server không lưu và không log nội
// dung hội thoại.
@RestController
@RequestMapping("/api/agent")
public class AgentController {

    private final AgentService agentService;
    private final ChatRateLimiter rateLimiter;

    public AgentController(AgentService agentService, ChatRateLimiter rateLimiter) {
        this.agentService = agentService;
        this.rateLimiter = rateLimiter;
    }

    // me là null khi khách hỏi.
    @PostMapping("/ask")
    AgentAnswer ask(@AuthenticationPrincipal AppUserDetails me, @Valid @RequestBody AskRequest body,
                    HttpServletRequest request) {
        rateLimiter.acquire(request.getSession().getId(), request.getRemoteAddr());
        return agentService.ask(body.message(), body.history(), me == null ? null : Reader.of(me));
    }

    @ExceptionHandler(TooManyChatRequestsException.class)
    ResponseEntity<ProblemDetail> hoiQuaNhieu(TooManyChatRequestsException ex) {
        long seconds = Math.max(1, ex.retryAfter().plusMillis(999).toSeconds());
        long minutes = (seconds + 59) / 60;
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(seconds))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                        "Bạn đã hỏi quá nhiều lần. Vui lòng thử lại sau " + minutes + " phút."));
    }

    @ExceptionHandler(AiUnavailableException.class)
    ProblemDetail troLyLoi() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_GATEWAY,
                "Trợ lý đang không trả lời được. Vui lòng thử lại sau.");
    }

    @ExceptionHandler(AiTimeoutException.class)
    ProblemDetail troLyQuaLau() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.GATEWAY_TIMEOUT,
                "Trợ lý trả lời quá lâu. Vui lòng thử lại.");
    }
}
