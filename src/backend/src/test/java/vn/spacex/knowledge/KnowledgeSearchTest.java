package vn.spacex.knowledge;

import org.junit.jupiter.api.Test;
import vn.spacex.access.Reader;
import vn.spacex.site.SitePages;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class KnowledgeSearchTest {

    private final KnowledgeChunkRepository repository = mock(KnowledgeChunkRepository.class);
    private final KnowledgeSearch search = new KnowledgeSearch(repository, new SitePages());

    private static ChunkHit chunk(long id, String bai, String tenBai, String muc, String noiDung) {
        ChunkHit hit = mock(ChunkHit.class);
        when(hit.getId()).thenReturn(id);
        when(hit.getLessonSlug()).thenReturn(bai);
        when(hit.getLessonTitle()).thenReturn(tenBai);
        when(hit.getHeading()).thenReturn(muc);
        when(hit.getContent()).thenReturn(noiDung);
        return hit;
    }

    @Test
    void khachChiTimTrongTrangThongTinVaKhongDocDoanBaiHocNao() {
        List<Passage> ketQua = search.search("Đơn hàng hết hạn sau bao lâu?", null, 3);

        assertThat(ketQua).isNotEmpty();
        assertThat(ketQua.getFirst().title()).isEqualTo("Hướng dẫn thanh toán — Đơn hàng hết hạn");
        assertThat(ketQua.getFirst().path()).isEqualTo("/huong-dan-thanh-toan#muc-don-hang-het-han");
        assertThat(ketQua.getFirst().content()).contains("24 giờ");
        verify(repository, never()).findReadable(anyLong(), anyBoolean());
    }

    // Trang chính sách do giao diện dựng, không có id mục: trích dẫn tới cả trang.
    @Test
    void trichDanChinhSachKhongKemMuc() {
        List<Passage> ketQua = search.search("Câu hỏi gửi trợ lý AI có được lưu không?", null, 3);

        assertThat(ketQua).extracting(Passage::path).contains("/chinh-sach-bao-mat");
    }

    @Test
    void nguoiDangNhapTimCaDoanBaiHocDuocDocKemDuongDanToiMuc() {
        ChunkHit mucCon = chunk(5, "mang-lan", "Mạng máy tính", "Mạng cục bộ", "Mạng LAN nối máy gần nhau.");
        ChunkHit moDau = chunk(6, "mang-lan", "Mạng máy tính", "Mạng máy tính", "Mạng máy tính gồm nhiều máy.");
        when(repository.findReadable(7, false)).thenReturn(List.of(mucCon, moDau));

        List<Passage> ketQua = search.search("mạng máy tính LAN", new Reader(7, false), 3);

        assertThat(ketQua).extracting(Passage::path)
                .containsExactlyInAnyOrder("/bai/mang-lan#muc-mang-cuc-bo", "/bai/mang-lan");
        assertThat(ketQua).extracting(Passage::key).contains("chunk:5", "chunk:6");
    }
}
