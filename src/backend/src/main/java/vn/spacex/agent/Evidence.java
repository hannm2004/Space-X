package vn.spacex.agent;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

// Những gì công cụ đã thật sự truy xuất trong một lượt hỏi. Số trích dẫn chỉ có nghĩa nếu nằm ở đây.
public final class Evidence {

    private static final int MAX_CARDS = 5;

    private final Map<String, Citation> sources = new LinkedHashMap<>();
    private final List<Citation> numbered = new ArrayList<>();
    private final Map<String, CourseCard> cards = new LinkedHashMap<>();

    // Trả số của nguồn; cùng một nguồn truy xuất lại giữ số cũ.
    public int source(String key, String title, String path) {
        return sources.computeIfAbsent(key, ignored -> {
            Citation citation = new Citation(numbered.size() + 1, title, path);
            numbered.add(citation);
            return citation;
        }).n();
    }

    public Optional<Citation> citation(int n) {
        return n >= 1 && n <= numbered.size() ? Optional.of(numbered.get(n - 1)) : Optional.empty();
    }

    public void course(CourseCard card) {
        cards.putIfAbsent(card.slug(), card);
    }

    public List<CourseCard> cards() {
        return cards.values().stream().limit(MAX_CARDS).toList();
    }

    // Thẻ của những khóa câu trả lời trích dẫn; không trích dẫn khóa nào thì đưa mọi thẻ đã tìm thấy.
    public List<CourseCard> cardsFor(Collection<Citation> cited) {
        List<CourseCard> mentioned = cards.values().stream()
                .filter(card -> cited.stream().anyMatch(citation -> citation.path().equals(card.path())))
                .limit(MAX_CARDS)
                .toList();
        return mentioned.isEmpty() ? cards() : mentioned;
    }
}
