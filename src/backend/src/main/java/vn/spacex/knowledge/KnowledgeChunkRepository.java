package vn.spacex.knowledge;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.spacex.access.AccessRules;

import java.util.List;

public interface KnowledgeChunkRepository extends JpaRepository<KnowledgeChunk, Long> {

    // Mọi đoạn người hỏi được đọc. Quyền đọc là đúng quy tắc của đọc bài (AccessRules), lọc ngay trong truy vấn:
    // đoạn không được đọc không rời database nên không thể lọt vào lời nhắc gửi AI. Xếp hạng ở PassageRanker.
    @Query(value = """
            select k.id as id, k.heading as heading, k.content as content,
                   l.slug as lessonSlug, l.title as lessonTitle
            from knowledge_chunks k
            join lessons l on l.id = k.lesson_id
            where""" + AccessRules.LESSON_READABLE + """
            order by k.id""", nativeQuery = true)
    List<ChunkHit> findReadable(@Param("userId") long userId, @Param("admin") boolean admin);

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
