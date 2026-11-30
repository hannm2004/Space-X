package vn.spacex.knowledge;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// Giữ chỉ mục tri thức khớp với bài học. Mọi bài đều được chia đoạn, kể cả bài nháp: ai được đọc đoạn nào do truy vấn
// quyết định (KnowledgeChunkRepository), nên đổi trạng thái bài hay loại khóa không phải dựng lại chỉ mục.
@Service
public class KnowledgeIndexer {

    private final KnowledgeChunkRepository repository;

    public KnowledgeIndexer(KnowledgeChunkRepository repository) {
        this.repository = repository;
    }

    // Thay toàn bộ đoạn của một bài. Chạy chung transaction với việc ghi bài nên bài và chỉ mục không lệch nhau.
    @Transactional
    public int index(long lessonId, String title, String contentMd) {
        repository.deleteByLessonId(lessonId);
        List<MarkdownChunker.Chunk> chunks = MarkdownChunker.chunk(title, contentMd);
        for (int i = 0; i < chunks.size(); i++) {
            repository.save(KnowledgeChunk.of(lessonId, i, chunks.get(i)));
        }
        return chunks.size();
    }

    @Transactional
    public ReindexResult reindexAll() {
        return indexEach(repository.findAllLessonTexts());
    }

    // Chỉ dựng cho bài chưa có đoạn nào (bài có từ trước khi có chỉ mục).
    @Transactional
    public ReindexResult indexMissing() {
        return indexEach(repository.findLessonTextsWithoutChunks());
    }

    private ReindexResult indexEach(List<LessonText> lessons) {
        int chunks = 0;
        for (LessonText lesson : lessons) {
            chunks += index(lesson.getId(), lesson.getTitle(), lesson.getContentMd());
        }
        return new ReindexResult(lessons.size(), chunks);
    }
}
