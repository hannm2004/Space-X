package vn.spacex.payment;

// Những gì người mua cần để chuyển khoản: gõ tay theo các dòng này, hoặc quét mã QR dựng từ qrPayload.
public record TransferInstructions(String bankName, String accountNumber, String accountName, long amountVnd,
                                   String content, String qrPayload) {
}
