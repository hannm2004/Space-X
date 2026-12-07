package vn.spacex.email;

// Một thư văn bản thuần gửi tới một người nhận.
public record EmailMessage(String to, String subject, String text) {
}
