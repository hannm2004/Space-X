package vn.spacex.payment;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class VietQrPayloadTest {

    // Giá trị chuẩn của CRC-16/CCITT-FALSE cho chuỗi "123456789".
    @Test
    void crcDungChuanCcittFalse() {
        assertThat(VietQrPayload.crc16("123456789")).isEqualTo("29B1");
    }

    @Test
    void crcLuonDuBonKyTu() {
        assertThat(VietQrPayload.crc16("")).isEqualTo("FFFF");
    }

    // Mỗi trường là "mã 2 số + độ dài 2 số + giá trị"; CRC của chuỗi mẫu được tính bằng công cụ khác (Python).
    @Test
    void ghepDungCacTruongCuaChuyenKhoanVietQr() {
        assertThat(VietQrPayload.build("000000", "0000000000", 1_500_000, "SXZZ98YW76")).isEqualTo(
                "000201"
                        + "010212"
                        + "3854" + "0010A000000727" + "0124" + "0006000000" + "01100000000000" + "0208QRIBFTTA"
                        + "5303704"
                        + "54071500000"
                        + "5802VN"
                        + "6214" + "0810SXZZ98YW76"
                        + "6304DB71");
    }

    @Test
    void doDaiThayDoiTheoSoTaiKhoanVaSoTien() {
        String payload = VietQrPayload.build("123456", "12345", 7, "NOIDUNG");

        assertThat(payload).contains("0006123456" + "010512345", "54017", "62110807NOIDUNG");
        assertThat(payload).endsWith(VietQrPayload.crc16(payload.substring(0, payload.length() - 4)));
    }

    @Test
    void tuChoiDuLieuKhongHopLe() {
        assertThatThrownBy(() -> VietQrPayload.build("12345", "1", 1, "A"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> VietQrPayload.build("000000", "", 1, "A"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> VietQrPayload.build("000000", "1".repeat(20), 1, "A"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> VietQrPayload.build("000000", "1", 0, "A"))
                .isInstanceOf(IllegalArgumentException.class);
        // Độ dài trường tính theo ký tự nên nội dung chỉ nhận chữ không dấu và số.
        assertThatThrownBy(() -> VietQrPayload.build("000000", "1", 1, "Học phí"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> VietQrPayload.build("000000", "1", 1, "A".repeat(26)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
