package vn.spacex.agent;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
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
import vn.spacex.common.web.ClientIpResolver;

// Khung chat: công khai nhưng vẫn đòi CSRF (SecurityConfig) và bị giới hạn số câu. Server không lưu và không log nội
// dung hội thoại.
@RestController
@RequestMapping("/api/agent")
public class AgentController {

    private final AgentService agentService;
    private final ChatRateLimiter rateLimiter;
    private final ClientIpResolver clientIp;

    public AgentController(AgentService agentService, ChatRateLimiter rateLimiter, ClientIpResolver clientIp) {
        this.agentService = agentService;
        this.rateLimiter = rateLimiter;
        this.clientIp = clientIp;
    }

    // me là null khi khách hỏi. getSession(false): khách chưa có phiên thì không tạo phiên (mỗi phiên là một dòng trong
    // MySQL) chỉ để đếm câu hỏi; giới hạn theo địa chỉ và cả hệ thống vẫn áp dụng cho họ.
    @PostMapping("/ask")
    AgentAnswer ask(@AuthenticationPrincipal AppUserDetails me, @Valid @RequestBody AskRequest body,
                    HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        rateLimiter.acquire(session == null ? null : session.getId(), clientIp.of(request));
        return agentService.ask(body.message(), body.history(), me == null ? null : Reader.of(me));
    }

    @ExceptionHandler(TooManyChatRequestsException.class)
    ResponseEntity<ProblemDetail> hoiQuaNhieu(TooManyChatRequestsException ex) {
        long seconds = Math.max(1, ex.retryAfter().plusMillis(999).toSeconds());
        long minutes = (seconds + 59) / 60;
        String detail = ex.systemWide()
                ? "Trợ lý đang có quá nhiều lượt hỏi. Vui lòng thử lại sau " + minutes + " phút."
                : "Bạn đã hỏi quá nhiều lần. Vui lòng thử lại sau " + minutes + " phút.";
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(seconds))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, detail));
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
