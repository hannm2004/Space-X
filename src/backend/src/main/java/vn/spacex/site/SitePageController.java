package vn.spacex.site;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// Công khai (SecurityConfig), chỉ đọc.
@RestController
@RequestMapping("/api/site/pages")
public class SitePageController {

    private final SitePages sitePages;

    public SitePageController(SitePages sitePages) {
        this.sitePages = sitePages;
    }

    @GetMapping("/{slug}")
    SitePage page(@PathVariable String slug) {
        return sitePages.find(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy trang"));
    }
}
