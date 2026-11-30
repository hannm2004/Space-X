package vn.spacex.knowledge;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

// Khi khởi động, chia đoạn cho những bài chưa có đoạn, để bản đã deploy không cần thao tác tay.
@Component
public class KnowledgeBackfill implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(KnowledgeBackfill.class);

    private final KnowledgeIndexer indexer;

    public KnowledgeBackfill(KnowledgeIndexer indexer) {
        this.indexer = indexer;
    }

    @Override
    public void run(ApplicationArguments args) {
        ReindexResult result = indexer.indexMissing();
        if (result.chunks() > 0) {
            log.info("Đã chia {} đoạn tri thức cho {} bài chưa có chỉ mục", result.chunks(), result.lessons());
        }
    }
}
