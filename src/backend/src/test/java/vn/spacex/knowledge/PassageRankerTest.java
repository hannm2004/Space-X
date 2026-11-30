package vn.spacex.knowledge;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PassageRankerTest {

    private static Passage doan(String key, String title, String content) {
        return new Passage(key, title, content, "/bai/" + key);
    }

    private static List<String> tim(List<Passage> doan, String cau, int gioiHan) {
        return PassageRanker.rank(doan, cau, gioiHan).stream().map(Passage::key).toList();
    }

    private final List<Passage> kho = List.of(
            doan("mang", "Mạng máy tính — Phân loại", "Mạng LAN kết nối các máy trong phạm vi nhỏ."),
            doan("bang-tinh", "Bảng tính — Hàm cơ bản", "Hàm SUM tính tổng, hàm AVERAGE tính trung bình."),
            doan("du-lieu", "Dữ liệu — Đơn vị", "Một KB bằng 1024 byte dữ liệu."),
            doan("tu-duy", "Sơ đồ tư duy — Công dụng", "Sơ đồ giúp sắp xếp ý tưởng."));

    @Test
    void doanKhopNhieuTuXepTruoc() {
        assertThat(tim(kho, "Hàm tính tổng trong bảng tính?", 2).getFirst()).isEqualTo("bang-tinh");
        assertThat(tim(kho, "Mạng LAN là gì?", 3)).containsExactly("mang");
    }

    // Tiếng Việt nhiều từ chỉ hai chữ ("số", "dữ", "cơ"): FULLTEXT mặc định bỏ qua, ở đây vẫn tìm được.
    @Test
    void tuHaiChuVanDuocTinh() {
        assertThat(tim(kho, "sơ đồ", 3)).containsExactly("tu-duy");
    }

    @Test
    void khongPhanBietDauVaHoaThuong() {
        assertThat(tim(kho, "SO DO TU DUY", 3)).first().isEqualTo("tu-duy");
    }

    // Chỉ trùng một từ vụn của câu hỏi dài thì không coi là bằng chứng.
    @Test
    void trungMotTuLeLoiThiKhongTraVe() {
        assertThat(tim(kho, "Thủ đô nước Pháp có bao nhiêu máy bay?", 3)).isEmpty();
    }

    @Test
    void cauChiGomTuHoiThiKhongTraGi() {
        assertThat(tim(kho, "là gì và thế nào?", 3)).isEmpty();
        assertThat(tim(kho, "   ", 3)).isEmpty();
        assertThat(tim(List.of(), "mạng", 3)).isEmpty();
    }

    @Test
    void tieuDeNangHonThanBai() {
        List<Passage> hai = List.of(
                doan("than", "Ôn tập", "Cuối bài có nhắc router và switch một lần giữa rất nhiều chữ khác về việc khác."),
                doan("tieu-de", "Router và switch", "Hai thiết bị mạng."));

        assertThat(tim(hai, "router switch", 2)).containsExactly("tieu-de", "than");
    }

    @Test
    void khongQuaSoKetQuaXin() {
        assertThat(tim(kho, "dữ liệu mạng hàm sơ đồ", 2)).hasSizeLessThanOrEqualTo(2);
    }
}
