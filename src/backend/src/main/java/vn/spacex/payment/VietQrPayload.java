package vn.spacex.payment;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

// Chuỗi nội dung của mã QR chuyển khoản theo chuẩn VietQR (NAPAS, dựa trên EMVCo). Mỗi trường gồm mã 2 chữ số,
// độ dài 2 chữ số rồi giá trị; trường "38" và "62" chứa các trường con theo cùng cách. Trường cuối "63" là CRC của
// toàn bộ chuỗi đứng trước, gồm cả "6304". Chỉ tạo chuỗi, không gọi dịch vụ ngoài nào.
public final class VietQrPayload {

    private static final Pattern BANK_BIN = Pattern.compile("\\d{6}");
    private static final Pattern ACCOUNT_NUMBER = Pattern.compile("[0-9A-Za-z]{1,19}");
    // Nội dung chuyển khoản: chữ không dấu và số, đủ cho mã đơn.
    private static final Pattern CONTENT = Pattern.compile("[0-9A-Za-z]{1,25}");

    private VietQrPayload() {
    }

    public static String build(String bankBin, String accountNumber, long amountVnd, String content) {
        require(isBankBin(bankBin), "Mã ngân hàng phải gồm 6 chữ số");
        require(isAccountNumber(accountNumber), "Số tài khoản gồm 1 đến 19 chữ hoặc số");
        require(amountVnd > 0, "Số tiền phải lớn hơn 0");
        require(content != null && CONTENT.matcher(content).matches(),
                "Nội dung chuyển khoản gồm 1 đến 25 chữ không dấu hoặc số");

        String beneficiary = field("00", bankBin) + field("01", accountNumber);
        String payload = field("00", "01")
                // 12: mã động, dùng cho một lần trả với số tiền định sẵn.
                + field("01", "12")
                // A000000727 là mã của NAPAS; QRIBFTTA là chuyển nhanh tới số tài khoản.
                + field("38", field("00", "A000000727") + field("01", beneficiary) + field("02", "QRIBFTTA"))
                // 704: đồng Việt Nam theo ISO 4217.
                + field("53", "704")
                + field("54", Long.toString(amountVnd))
                + field("58", "VN")
                + field("62", field("08", content))
                + "6304";
        return payload + crc16(payload);
    }

    static boolean isBankBin(String value) {
        return value != null && BANK_BIN.matcher(value).matches();
    }

    static boolean isAccountNumber(String value) {
        return value != null && ACCOUNT_NUMBER.matcher(value).matches();
    }

    // CRC-16/CCITT-FALSE: đa thức 0x1021, giá trị đầu 0xFFFF, không đảo bit; trả 4 chữ số hex viết hoa.
    static String crc16(String data) {
        int crc = 0xFFFF;
        for (byte b : data.getBytes(StandardCharsets.US_ASCII)) {
            crc ^= (b & 0xFF) << 8;
            for (int bit = 0; bit < 8; bit++) {
                crc = (crc & 0x8000) != 0 ? (crc << 1) ^ 0x1021 : crc << 1;
                crc &= 0xFFFF;
            }
        }
        return String.format("%04X", crc);
    }

    private static String field(String id, String value) {
        return id + String.format("%02d", value.length()) + value;
    }

    private static void require(boolean condition, String message) {
        if (!condition) {
            throw new IllegalArgumentException(message);
        }
    }
}
