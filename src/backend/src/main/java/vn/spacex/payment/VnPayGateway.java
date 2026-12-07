package vn.spacex.payment;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.stream.Collectors;

// VNPay sandbox (API 2.1.0). Chữ ký là HMAC-SHA512 trên chuỗi "tên=giá trị" của mọi tham số vnp_ (trừ vnp_SecureHash),
// sắp theo tên, giá trị mã hóa URL, nối bằng "&". Khóa bí mật chỉ nằm trong bộ nhớ, không đi vào đường dẫn hay log.
public class VnPayGateway implements PaymentGateway {

    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    // Mỗi lần trả qua VNPay có hạn riêng, ngắn hơn hạn 24 giờ của đơn.
    private static final Duration PAYMENT_WINDOW = Duration.ofMinutes(15);
    private static final String HASH_FIELD = "vnp_SecureHash";

    private final String tmnCode;
    private final byte[] secret;
    private final String payUrl;
    private final String siteBaseUrl;

    public VnPayGateway(String tmnCode, String secret, String payUrl, String siteBaseUrl) {
        this.tmnCode = tmnCode;
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.payUrl = payUrl;
        this.siteBaseUrl = siteBaseUrl.endsWith("/") ? siteBaseUrl.substring(0, siteBaseUrl.length() - 1) : siteBaseUrl;
    }

    @Override
    public boolean enabled() {
        return true;
    }

    @Override
    public String createPaymentUrl(GatewayPaymentRequest request) {
        TreeMap<String, String> params = new TreeMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", tmnCode);
        // VNPay tính số tiền nhân 100 (đơn vị nhỏ nhất).
        params.put("vnp_Amount", String.valueOf(request.amountVnd() * 100));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", request.orderCode());
        params.put("vnp_OrderInfo", request.orderInfo());
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", siteBaseUrl + "/don-hang/" + request.orderCode());
        params.put("vnp_IpAddr", request.ipAddress());
        params.put("vnp_CreateDate", STAMP.format(request.now().atZone(VIETNAM)));
        params.put("vnp_ExpireDate", STAMP.format(request.now().plus(PAYMENT_WINDOW).atZone(VIETNAM)));
        String query = canonical(params);
        return payUrl + "?" + query + "&" + HASH_FIELD + "=" + sign(query);
    }

    @Override
    public Optional<GatewayNotification> parseNotification(Map<String, String> params) {
        String given = params.get(HASH_FIELD);
        if (given == null || given.isBlank()) {
            return Optional.empty();
        }
        TreeMap<String, String> signed = new TreeMap<>();
        params.forEach((name, value) -> {
            // Chỉ các tham số vnp_ nằm trong chữ ký; vnp_SecureHashType (nếu có) cũng không ký.
            if (name.startsWith("vnp_") && !name.startsWith(HASH_FIELD) && value != null && !value.isEmpty()) {
                signed.put(name, value);
            }
        });
        String expected = sign(canonical(signed));
        if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                given.toLowerCase().getBytes(StandardCharsets.US_ASCII))) {
            return Optional.empty();
        }
        if (!tmnCode.equals(signed.get("vnp_TmnCode"))) {
            return Optional.empty();
        }
        String code = signed.get("vnp_TxnRef");
        String transactionNo = signed.get("vnp_TransactionNo");
        Long amount = parseAmount(signed.get("vnp_Amount"));
        if (code == null || transactionNo == null || amount == null) {
            return Optional.empty();
        }
        boolean success = "00".equals(signed.get("vnp_ResponseCode")) && "00".equals(signed.get("vnp_TransactionStatus"));
        return Optional.of(new GatewayNotification(code, amount, transactionNo, success));
    }

    // Số tiền VNPay gửi là đồng nhân 100; không chia hết cho 100 hay không phải số thì không đáng tin.
    private static Long parseAmount(String raw) {
        if (raw == null) {
            return null;
        }
        try {
            long value = Long.parseLong(raw);
            return value > 0 && value % 100 == 0 ? value / 100 : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String canonical(Map<String, String> sorted) {
        return sorted.entrySet().stream()
                .map(e -> e.getKey() + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII))
                .collect(Collectors.joining("&"));
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(secret, "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Không ký được bằng HMAC-SHA512", e);
        }
    }
}
