package vn.spacex.site;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import vn.spacex.common.error.GlobalExceptionHandler;
import vn.spacex.common.security.SecurityConfig;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Nội dung trang thông tin (thanh toán, liên hệ) đọc từ tệp trong ứng dụng; trang web và chatbot dùng chung.
@WebMvcTest(SitePageController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class, SitePages.class})
class SitePageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private SitePages sitePages;

    @Test
    void khachDocDuocTrangHuongDanThanhToan() throws Exception {
        mockMvc.perform(get("/api/site/pages/huong-dan-thanh-toan"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slug").value("huong-dan-thanh-toan"))
                .andExpect(jsonPath("$.title").value("Hướng dẫn thanh toán"))
                .andExpect(jsonPath("$.contentMd", containsString("không thu tiền thật")))
                .andExpect(jsonPath("$.contentMd", containsString("## Chuyển khoản và xác nhận")));
    }

    @Test
    void trangLienHeNoiRoThongTinHuCau() throws Exception {
        mockMvc.perform(get("/api/site/pages/lien-he"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentMd", containsString("hư cấu")))
                .andExpect(jsonPath("$.contentMd", containsString("lienhe@space-x.example")));
    }

    @Test
    void trangKhongCoTra404() throws Exception {
        mockMvc.perform(get("/api/site/pages/khong-co")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/site/pages/application.properties")).andExpect(status().isNotFound());
    }

    // Mỗi trang có đường dẫn trong ứng dụng để chatbot trích dẫn tới.
    @Test
    void moiTrangCoDuongDanVaNoiDung() {
        assertThat(sitePages.all()).extracting(SitePage::path)
                .containsExactly("/huong-dan-thanh-toan", "/lien-he", "/chinh-sach-bao-mat");
        assertThat(sitePages.all()).allSatisfy(page -> assertThat(page.contentMd()).contains("## "));
    }
}
