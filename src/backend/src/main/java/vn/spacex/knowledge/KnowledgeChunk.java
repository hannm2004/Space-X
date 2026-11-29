package vn.spacex.knowledge;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

// Một đoạn của bài học để chatbot truy xuất (bảng của V1). Xóa bài thì đoạn bị xóa theo.
@Entity
@Table(name = "knowledge_chunks")
public class KnowledgeChunk {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lesson_id", nullable = false)
    private Long lessonId;

    @Column(name = "chunk_index", nullable = false)
    private int chunkIndex;

    @Column(nullable = false)
    private String heading;

    @Column(nullable = false)
    private String content;

    protected KnowledgeChunk() {
    }

    static KnowledgeChunk of(long lessonId, int chunkIndex, MarkdownChunker.Chunk chunk) {
        KnowledgeChunk entity = new KnowledgeChunk();
        entity.lessonId = lessonId;
        entity.chunkIndex = chunkIndex;
        entity.heading = chunk.heading();
        entity.content = chunk.content();
        return entity;
    }
}
