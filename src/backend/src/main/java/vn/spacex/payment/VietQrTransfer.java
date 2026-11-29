package vn.spacex.payment;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

// Tài khoản nhận chuyển khoản, lấy từ cấu hình. Mặc định là tài khoản hư cấu với mã ngân hàng không có thật, nên
// ứng dụng ngân hàng không chuyển tiền được: đây là môi trường thử nghiệm, không thu tiền thật.
@Component
public class VietQrTransfer {

    private final String bankBin;
    private final String bankName;
    private final String accountNumber;
    private final String accountName;

    public VietQrTransfer(@Value("${app.payment.bank-bin}") String bankBin,
                          @Value("${app.payment.bank-name}") String bankName,
                          @Value("${app.payment.account-number}") String accountNumber,
                          @Value("${app.payment.account-name}") String accountName) {
        require(VietQrPayload.isBankBin(bankBin), "PAYMENT_BANK_BIN phải gồm 6 chữ số");
        require(!bankName.isBlank(), "PAYMENT_BANK_NAME không được để trống");
        require(VietQrPayload.isAccountNumber(accountNumber), "PAYMENT_ACCOUNT_NUMBER gồm 1 đến 19 chữ hoặc số");
        require(!accountName.isBlank(), "PAYMENT_ACCOUNT_NAME không được để trống");
        this.bankBin = bankBin;
        this.bankName = bankName;
        this.accountNumber = accountNumber;
        this.accountName = accountName;
    }

    public TransferInstructions instructionsFor(String orderCode, long amountVnd) {
        return new TransferInstructions(bankName, accountNumber, accountName, amountVnd, orderCode,
                VietQrPayload.build(bankBin, accountNumber, amountVnd, orderCode));
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new IllegalStateException(message);
        }
    }
}
