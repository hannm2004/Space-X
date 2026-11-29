package vn.spacex.knowledge;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.spacex.access.AccessRules;

import java.util.List;

public interface KnowledgeChunkRepository extends JpaRepository<KnowledgeChunk, Long> {

    // FULLTEXT trên (heading, content). Quyền đọc là đúng quy tắc của đọc bài (AccessRules), lọc ngay trong truy vấn:
    // đoạn người hỏi không được đọc không rời database nên không thể lọt vào lời nhắc gửi AI. Từ khóa được bind.
    @Query(value = """
            select k.id as id, k.heading as heading, k.content as content,
                   l.slug as lessonSlug, l.title as lessonTitle
            from knowledge_chunks k
            join lessons l on l.id = k.lesson_id
            where match(k.heading, k.content) against (:query in natural language mode) and"""
            + AccessRules.LESSON_READABLE + """
            order by match(k.heading, k.content) against (:query in natural language mode) desc, k.id
            limit :limit""", nativeQuery = true)
    List<ChunkHit> searchReadable(@Param("query") String query, @Param("userId") long userId,
                                  @Param("admin") boolean admin, @Param("limit") int limit);

    @Modifying
    @Query("delete from KnowledgeChunk k where k.lessonId = :lessonId")
    void deleteByLessonId(@Param("lessonId") long lessonId);

    @Query(value = "select l.id as id, l.title as title, l.content_md as contentMd from lessons l order by l.id",
            nativeQuery = true)
    List<LessonText> findAllLessonTexts();

    @Query(value = """
            select l.id as id, l.title as title, l.content_md as contentMd from lessons l
            where not exists (select 1 from knowledge_chunks k where k.lesson_id = l.id)
            order by l.id""", nativeQuery = true)
    List<LessonText> findLessonTextsWithoutChunks();
}
