package vn.spacex.payment;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class VietQrTransferTest {

    @Test
    void huongDanChuyenKhoanDungTaiKhoanCauHinhSoTienVaMaDon() {
        VietQrTransfer transfer = new VietQrTransfer("123456", "NGAN HANG MAU", "0123456789", "SPACE-X");

        TransferInstructions huongDan = transfer.instructionsFor("SXAB23CD45", 250_000);

        assertThat(huongDan.bankName()).isEqualTo("NGAN HANG MAU");
        assertThat(huongDan.accountNumber()).isEqualTo("0123456789");
        assertThat(huongDan.accountName()).isEqualTo("SPACE-X");
        assertThat(huongDan.amountVnd()).isEqualTo(250_000);
        assertThat(huongDan.content()).isEqualTo("SXAB23CD45");
        assertThat(huongDan.qrPayload())
                .isEqualTo(VietQrPayload.build("123456", "0123456789", 250_000, "SXAB23CD45"));
    }

    // Cấu hình sai thì ứng dụng không khởi động, thay vì đưa cho người mua một mã QR hỏng.
    @Test
    void cauHinhSaiThiKhongKhoiDong() {
        assertThatThrownBy(() -> new VietQrTransfer("ABC", "NGAN HANG", "1", "TEN"))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("PAYMENT_BANK_BIN");
        assertThatThrownBy(() -> new VietQrTransfer("000000", "NGAN HANG", "12 34", "TEN"))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("PAYMENT_ACCOUNT_NUMBER");
        assertThatThrownBy(() -> new VietQrTransfer("000000", " ", "1", "TEN"))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("PAYMENT_BANK_NAME");
        assertThatThrownBy(() -> new VietQrTransfer("000000", "NGAN HANG", "1", ""))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("PAYMENT_ACCOUNT_NAME");
    }
}
