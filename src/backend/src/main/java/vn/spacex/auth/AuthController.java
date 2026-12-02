package vn.spacex.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.AccountStatusException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.spacex.common.web.ClientIpResolver;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthenticationManager authenticationManager;
    private final LoginAttemptLimiter loginAttemptLimiter;
    private final ClientIpResolver clientIp;
    private final SecurityContextRepository securityContextRepository = new HttpSessionSecurityContextRepository();
    private final SecurityContextHolderStrategy securityContextHolderStrategy = SecurityContextHolder.getContextHolderStrategy();

    public AuthController(AuthService authService, AuthenticationManager authenticationManager,
                          LoginAttemptLimiter loginAttemptLimiter, ClientIpResolver clientIp) {
        this.authService = authService;
        this.authenticationManager = authenticationManager;
        this.loginAttemptLimiter = loginAttemptLimiter;
        this.clientIp = clientIp;
    }

    // Đăng ký không tự đăng nhập (D24): học sinh phải gọi tiếp /login.
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    void register(@Valid @RequestBody RegisterRequest request) {
        authService.register(request);
    }

    @PostMapping("/login")
    UserResponse login(@Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        String ip = clientIp.of(request);
        loginAttemptLimiter.acquire(body.email(), ip);
        // Lỗi hạ tầng (database sập...) là AuthenticationServiceException, không nằm trong handler 401 bên dưới
        // nên rơi xuống GlobalExceptionHandler thành 500: database sập không có nghĩa là người dùng gõ sai mật khẩu.
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(body.email(), body.password()));
        } catch (AuthenticationServiceException e) {
            loginAttemptLimiter.release(body.email(), ip);
            throw e;
        }
        loginAttemptLimiter.succeeded(body.email(), ip);
        // Đổi session ID sau khi đăng nhập để chống session fixation.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        SecurityContext context = securityContextHolderStrategy.createEmptyContext();
        context.setAuthentication(authentication);
        securityContextHolderStrategy.setContext(context);
        securityContextRepository.saveContext(context, request, response);
        return UserResponse.from((AppUserDetails) authentication.getPrincipal());
    }

    // Mọi lý do thất bại (không có email, sai mật khẩu, bị khóa, tài khoản Google) cùng một câu để không dò được email (D25).
    // AccountStatusException gồm DisabledException (bị khóa), LockedException, AccountExpiredException...
    @ExceptionHandler({BadCredentialsException.class, AccountStatusException.class})
    ProblemDetail dangNhapThatBai() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không chính xác");
    }

    // Cùng một câu cho email có thật và email bịa. Retry-After tính bằng giây, làm tròn lên.
    @ExceptionHandler(TooManyLoginAttemptsException.class)
    ResponseEntity<ProblemDetail> thuQuaNhieuLan(TooManyLoginAttemptsException ex) {
        long seconds = Math.max(1, ex.retryAfter().plusMillis(999).toSeconds());
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(seconds))
                .body(ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
                        "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau."));
    }
}
