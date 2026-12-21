package vn.spacex.email;

// text luôn có (trình đọc thư không hiện HTML); html có thể null.
public record EmailMessage(String to, String subject, String text, String html) {

    public EmailMessage(String to, String subject, String text) {
        this(to, subject, text, null);
    }
}
