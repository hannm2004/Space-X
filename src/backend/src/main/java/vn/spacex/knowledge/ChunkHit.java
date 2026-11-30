package vn.spacex.knowledge;

// Một đoạn tìm được, kèm bài chứa nó.
public interface ChunkHit {

    Long getId();

    String getHeading();

    String getContent();

    String getLessonSlug();

    String getLessonTitle();
}
