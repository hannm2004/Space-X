package vn.spacex.knowledge;

import org.springframework.stereotype.Component;
import vn.spacex.access.Reader;
import vn.spacex.site.SitePage;
import vn.spacex.site.SitePages;

import java.util.ArrayList;
import java.util.List;

// Truy xuất của RAG: gom đoạn người hỏi được đọc (bài học theo AccessRules, lọc ngay trong truy vấn) và các trang
// thông tin công khai, rồi xếp hạng chung. Khách chỉ tìm trong trang thông tin.
@Component
public class KnowledgeSearch {

    private final KnowledgeChunkRepository chunks;
    private final List<Passage> sitePassages;

    public KnowledgeSearch(KnowledgeChunkRepository chunks, SitePages pages) {
        this.chunks = chunks;
        this.sitePassages = pages.all().stream()
                .flatMap(page -> MarkdownChunker.chunk(page.title(), page.contentMd()).stream()
                        .map(chunk -> sitePassage(page, chunk)))
                .toList();
    }

    public List<Passage> search(String query, Reader reader, int limit) {
        List<Passage> candidates = new ArrayList<>();
        if (reader != null) {
            for (ChunkHit hit : chunks.findReadable(reader.userId(), reader.admin())) {
                candidates.add(new Passage("chunk:" + hit.getId(), title(hit.getLessonTitle(), hit.getHeading()),
                        hit.getContent(),
                        path("/bai/" + hit.getLessonSlug(), hit.getLessonTitle(), hit.getHeading())));
            }
        }
        candidates.addAll(sitePassages);
        return PassageRanker.rank(candidates, query, limit);
    }

    // Các phần của cùng một mục dùng chung đường dẫn nên chung một số trích dẫn.
    private static Passage sitePassage(SitePage page, MarkdownChunker.Chunk chunk) {
        String path = SitePages.POLICY_SLUG.equals(page.slug())
                ? page.path()
                : path(page.path(), page.title(), chunk.heading());
        String title = title(page.title(), chunk.heading());
        return new Passage("site:" + title, title, chunk.content(), path);
    }

    private static String title(String page, String heading) {
        return heading.equals(page) ? page : page + " — " + heading;
    }

    // Đoạn trước tiêu đề đầu tiên mang tên trang: liên kết tới đầu trang.
    private static String path(String page, String pageTitle, String heading) {
        return heading.equals(pageTitle) ? page : page + "#" + HeadingAnchors.of(heading);
    }
}
