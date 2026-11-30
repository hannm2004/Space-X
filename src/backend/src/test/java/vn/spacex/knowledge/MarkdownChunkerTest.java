package vn.spacex.knowledge;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MarkdownChunkerTest {

    private static List<MarkdownChunker.Chunk> chia(String markdown) {
        return MarkdownChunker.chunk("Mạng máy tính", markdown);
    }

    @Test
    void moiMucTheoTieuDeLaMotDoanDoanDauLayTenBai() {
        var doan = chia("""
                Mở đầu về mạng.

                ## Mạng LAN
                Phạm vi nhỏ.

                ### Internet ###
                Toàn cầu.
                """);

        assertThat(doan).containsExactly(
                new MarkdownChunker.Chunk("Mạng máy tính", "Mở đầu về mạng."),
                new MarkdownChunker.Chunk("Mạng LAN", "Phạm vi nhỏ."),
                new MarkdownChunker.Chunk("Internet", "Toàn cầu."));
    }

    @Test
    void mucRongBiBoQua() {
        var doan = chia("## Trống\n\n## Có chữ\nNội dung");

        assertThat(doan).containsExactly(new MarkdownChunker.Chunk("Có chữ", "Nội dung"));
    }

    @Test
    void dauThangTrongKhoiMaKhongPhaiTieuDe() {
        var doan = chia("""
                ## Python
                ```python
                # đây là chú thích
                print(1)
                ```
                ~~~
                ## cũng không phải tiêu đề
                ~~~
                """);

        assertThat(doan).hasSize(1);
        assertThat(doan.getFirst().content()).contains("# đây là chú thích", "## cũng không phải tiêu đề");
    }

    @Test
    void mucDaiDuocCatTheoDoanVanVaMoiPhanKhongQuaGioiHan() {
        String doanVan = "chữ ".repeat(100).strip();
        var doan = chia("## Dài\n" + (doanVan + "\n\n").repeat(10));

        assertThat(doan).hasSizeGreaterThan(1);
        assertThat(doan).allSatisfy(phan -> {
            assertThat(phan.heading()).isEqualTo("Dài");
            assertThat(phan.content().length()).isLessThanOrEqualTo(MarkdownChunker.MAX_CHARS);
        });
        assertThat(String.join("\n\n", doan.stream().map(MarkdownChunker.Chunk::content).toList()))
                .isEqualTo((doanVan + "\n\n").repeat(10).strip());
    }

    @Test
    void motDoanVanQuaDaiBiCatCungMaKhongMatChu() {
        String dai = "a".repeat(MarkdownChunker.MAX_CHARS * 2 + 5);

        var doan = chia(dai);

        assertThat(doan).hasSize(3);
        assertThat(String.join("", doan.stream().map(MarkdownChunker.Chunk::content).toList())).isEqualTo(dai);
    }

    @Test
    void anhChiGiuChuThich() {
        var doan = chia("Xem ![Sơ đồ mạng](/api/images/5) bên dưới.");

        assertThat(doan.getFirst().content()).isEqualTo("Xem Sơ đồ mạng bên dưới.");
    }

    @Test
    void tieuDeQuaDaiBiCatCho255KyTu() {
        var doan = chia("## " + "t".repeat(400) + "\nx");

        assertThat(doan.getFirst().heading()).hasSize(255);
    }

    @Test
    void noiDungTrangKhongCoDoanNao() {
        assertThat(chia("   \n\n")).isEmpty();
    }

    @Test
    void xuongDongKieuWindows() {
        assertThat(chia("## A\r\nmột\r\n\r\n## B\r\nhai\r\n"))
                .containsExactly(new MarkdownChunker.Chunk("A", "một"), new MarkdownChunker.Chunk("B", "hai"));
    }
}
