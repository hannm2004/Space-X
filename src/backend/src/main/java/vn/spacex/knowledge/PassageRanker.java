package vn.spacex.knowledge;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

// Xếp hạng đoạn theo BM25 trên âm tiết đã bỏ dấu và cặp âm tiết liền nhau ("sơ đồ", "nhị phân").
// Không dùng FULLTEXT của MySQL vì InnoDB mặc định bỏ từ dưới 3 ký tự, mà tiếng Việt rất nhiều âm tiết 2 ký tự.
// Tính trong bộ nhớ trên các đoạn người hỏi được đọc: đủ nhanh với vài trăm đoạn của đồ án.
public final class PassageRanker {

    private static final double K1 = 1.2;
    private static final double B = 0.75;
    // Một từ ở tiêu đề đáng giá bằng ba lần ở thân đoạn.
    private static final int TITLE_WEIGHT = 3;

    // Từ để hỏi và từ nối, so khi còn dấu: bỏ dấu rồi mới so thì "thế" nuốt mất "thẻ".
    private static final Set<String> STOPWORDS = words("""
            là gì thế nào ở đâu có không bao nhiêu tôi mình bạn em anh chị cho và của các một những được cần muốn hỏi
            về khi thì để làm sao nhé à với ra vậy như hay bằng trong trên ai đó này kia đến từ vì tại nếu rồi đã sẽ
            đang bị phải nên hoặc vẫn cũng còn rất lắm quá chưa chứ nhỉ ạ ơi giúp biết xin hãy vào theo qua mấy""");

    // Khi người hỏi gõ không dấu: chỉ bỏ những chữ ít trùng với từ mang nghĩa.
    private static final Set<String> UNACCENTED_STOPWORDS = words("""
            la gi nao khong bao nhieu toi minh cho cua cac mot nhung duoc can muon hoi ve khi thi lam sao nhe voi vay
            trong tren nay""");

    private PassageRanker() {
    }

    private record Indexed(Passage passage, Map<String, Integer> terms, int length) {
    }

    private record Scored(Passage passage, double score) {
    }

    // Đoạn phải chứa ít nhất hai từ khác nhau của câu hỏi (một nếu câu chỉ có một từ): trùng lẻ loi một âm tiết
    // không phải bằng chứng.
    public static List<Passage> rank(List<Passage> passages, String query, int limit) {
        List<String> tokens = tokens(query);
        boolean unaccented = tokens.stream().allMatch(token -> token.equals(HeadingAnchors.plain(token)));
        Set<String> words = new LinkedHashSet<>();
        Set<String> pairs = new LinkedHashSet<>();
        String previous = null;
        for (String token : tokens) {
            boolean skipped = STOPWORDS.contains(token) || unaccented && UNACCENTED_STOPWORDS.contains(token);
            String word = skipped ? null : HeadingAnchors.plain(token);
            if (word != null) {
                words.add(word);
                if (previous != null) {
                    pairs.add(previous + " " + word);
                }
            }
            previous = word;
        }
        if (words.isEmpty() || passages.isEmpty()) {
            return List.of();
        }
        List<Indexed> indexed = passages.stream().map(PassageRanker::index).toList();
        double averageLength = indexed.stream().mapToInt(Indexed::length).average().orElse(1);
        Set<String> wanted = new LinkedHashSet<>(words);
        wanted.addAll(pairs);
        Map<String, Double> idf = new HashMap<>();
        for (String term : wanted) {
            long found = indexed.stream().filter(one -> one.terms().containsKey(term)).count();
            idf.put(term, Math.log(1 + (indexed.size() - found + 0.5) / (found + 0.5)));
        }
        int required = Math.min(2, words.size());
        List<Scored> scored = new ArrayList<>();
        for (Indexed one : indexed) {
            if (words.stream().filter(one.terms()::containsKey).count() < required) {
                continue;
            }
            double norm = K1 * (1 - B + B * one.length() / averageLength);
            double score = 0;
            for (String term : wanted) {
                int count = one.terms().getOrDefault(term, 0);
                score += idf.get(term) * count * (K1 + 1) / (count + norm);
            }
            scored.add(new Scored(one.passage(), score));
        }
        // sorted giữ thứ tự ban đầu giữa các đoạn bằng điểm.
        return scored.stream()
                .sorted(Comparator.comparingDouble(Scored::score).reversed())
                .limit(limit)
                .map(Scored::passage)
                .toList();
    }

    private static Indexed index(Passage passage) {
        Map<String, Integer> terms = new HashMap<>();
        int length = add(terms, passage.title(), TITLE_WEIGHT) + add(terms, passage.content(), 1);
        return new Indexed(passage, terms, length);
    }

    // Trả độ dài đã tính trọng số (chỉ đếm từ đơn).
    private static int add(Map<String, Integer> terms, String text, int weight) {
        List<String> tokens = tokens(text);
        String previous = null;
        for (String token : tokens) {
            String word = HeadingAnchors.plain(token);
            terms.merge(word, weight, Integer::sum);
            if (previous != null) {
                terms.merge(previous + " " + word, weight, Integer::sum);
            }
            previous = word;
        }
        return tokens.size() * weight;
    }

    // Chữ thường còn dấu (dạng dựng sẵn), tách tại ký tự không phải chữ hay số.
    private static List<String> tokens(String text) {
        String normalized = Normalizer.normalize(text, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
        return Arrays.stream(normalized.split("[^\\p{L}\\p{M}\\p{N}]+"))
                .filter(token -> !token.isEmpty())
                .toList();
    }

    private static Set<String> words(String list) {
        return Set.copyOf(Arrays.asList(list.strip().split("\\s+")));
    }
}
