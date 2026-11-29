package vn.spacex.knowledge;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Dựng lại toàn bộ chỉ mục, cần khi đổi cách chia đoạn. Chỉ ADMIN (luật "/api/admin/**" trong SecurityConfig).
@RestController
@RequestMapping("/api/admin/knowledge")
public class AdminKnowledgeController {

    private final KnowledgeIndexer indexer;

    public AdminKnowledgeController(KnowledgeIndexer indexer) {
        this.indexer = indexer;
    }

    @PostMapping("/reindex")
    ReindexResult reindex() {
        return indexer.reindexAll();
    }
}
