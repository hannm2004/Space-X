package vn.spacex.auth;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import vn.spacex.common.error.GlobalExceptionHandler;
import vn.spacex.common.security.SecurityConfig;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// L6: giao diện chỉ hiện nút Google khi máy chủ đã cấu hình đăng nhập Google. Đường dẫn công khai vì trang đăng nhập
// và đăng ký cần hỏi trước khi có phiên.
@WebMvcTest(value = AuthProvidersController.class, properties = "app.google.client-id=id-thu")
@Import({SecurityConfig.class, GlobalExceptionHandler.class})
class AuthProvidersControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void khachHoiDuocVaGoogleBatKhiCoClientId() throws Exception {
        mockMvc.perform(get("/api/auth/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.google").value(true));
    }

    @Test
    void khongCoClientIdThiGoogleTat() {
        assertThat(new AuthProvidersController("").providers().google()).isFalse();
        assertThat(new AuthProvidersController("   ").providers().google()).isFalse();
    }
}
