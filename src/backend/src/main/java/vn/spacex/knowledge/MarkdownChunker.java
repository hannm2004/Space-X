package vn.spacex.knowledge;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// Chia nội dung Markdown của một bài thành các đoạn: mỗi mục theo tiêu đề là một đoạn, mục dài cắt tiếp theo đoạn văn.
// Đoạn đủ nhỏ để gửi vài đoạn cho mô hình, và đủ trọn ý vì cắt theo cấu trúc bài.
public final class MarkdownChunker {

    static final int MAX_CHARS = 1200;
    private static final int MAX_HEADING = 255;

    private static final Pattern HEADING = Pattern.compile("^ {0,3}#{1,6}\\s+(.*?)(?:\\s+#+)?\\s*$");
    private static final Pattern FENCE = Pattern.compile("^ {0,3}(```|~~~).*");
    // Đường dẫn ảnh không có nghĩa với người hỏi; giữ lại chú thích.
    private static final Pattern IMAGE = Pattern.compile("!\\[([^\\]]*)]\\([^)]*\\)");

    public record Chunk(String heading, String content) {
    }

    private MarkdownChunker() {
    }

    // Phần trước tiêu đề đầu tiên mang tên bài.
    public static List<Chunk> chunk(String lessonTitle, String markdown) {
        List<Chunk> chunks = new ArrayList<>();
        String heading = lessonTitle;
        StringBuilder section = new StringBuilder();
        // Dấu mở khối mã đang mở, hoặc null. Trong khối mã, "#" là chú thích chứ không phải tiêu đề.
        String fence = null;
        for (String line : markdown.replace("\r\n", "\n").split("\n", -1)) {
            Matcher fenceLine = FENCE.matcher(line);
            if (fenceLine.matches()) {
                if (fence == null) {
                    fence = fenceLine.group(1);
                } else if (fence.equals(fenceLine.group(1))) {
                    fence = null;
                }
            }
            Matcher headingLine = HEADING.matcher(line);
            if (fence == null && headingLine.matches() && !headingLine.group(1).isBlank()) {
                addSection(chunks, heading, section.toString());
                heading = headingLine.group(1);
                section.setLength(0);
            } else {
                section.append(line).append('\n');
            }
        }
        addSection(chunks, heading, section.toString());
        return chunks;
    }

    private static void addSection(List<Chunk> chunks, String heading, String raw) {
        String text = IMAGE.matcher(raw).replaceAll("$1").strip();
        if (text.isEmpty()) {
            return;
        }
        String title = heading.length() > MAX_HEADING ? heading.substring(0, MAX_HEADING) : heading;
        StringBuilder part = new StringBuilder();
        for (String paragraph : text.split("\n\\s*\n")) {
            String rest = paragraph.strip();
            if (rest.isEmpty()) {
                continue;
            }
            if (!part.isEmpty() && part.length() + 2 + rest.length() > MAX_CHARS) {
                chunks.add(new Chunk(title, part.toString()));
                part.setLength(0);
            }
            // Một đoạn văn dài hơn giới hạn (bảng, khối mã lớn) phải cắt cứng.
            while (rest.length() > MAX_CHARS) {
                chunks.add(new Chunk(title, rest.substring(0, MAX_CHARS)));
                rest = rest.substring(MAX_CHARS);
            }
            if (!part.isEmpty()) {
                part.append("\n\n");
            }
            part.append(rest);
        }
        if (!part.isEmpty()) {
            chunks.add(new Chunk(title, part.toString()));
        }
    }
}
