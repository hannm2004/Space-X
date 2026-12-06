package vn.spacex.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Công khai (SecurityConfig): cho giao diện biết các cách đăng nhập nào đang bật. Cùng điều kiện với GoogleLoginConfig:
// có GOOGLE_CLIENT_ID thì Google bật; không có thì không có đường dẫn /oauth2/... nên giao diện phải ẩn nút.
@RestController
@RequestMapping("/api/auth/providers")
public class AuthProvidersController {

    public record AuthProvidersResponse(boolean google) {
    }

    private final boolean google;

    public AuthProvidersController(@Value("${app.google.client-id:}") String googleClientId) {
        this.google = !googleClientId.isBlank();
    }

    @GetMapping
    AuthProvidersResponse providers() {
        return new AuthProvidersResponse(google);
    }
}
