package vn.spacex.site;

// Một trang thông tin công khai. path là đường dẫn trong ứng dụng, để chatbot trích dẫn tới.
public record SitePage(String slug, String title, String path, String contentMd) {
}
