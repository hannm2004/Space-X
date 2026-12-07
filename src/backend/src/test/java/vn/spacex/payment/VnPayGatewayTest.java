package vn.spacex.payment;

import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Không gọi VNPay thật: chữ ký được tính lại độc lập trong test bằng khóa giả.
class VnPayGatewayTest {

    private static final String BI_MAT = "bi-mat-thu-nghiem";
    // 08:00 UTC = 15:00 giờ Việt Nam (UTC+7), VNPay tính giờ Việt Nam.
    private static final Instant BAY_GIO = Instant.parse("2026-12-06T08:00:00Z");

    private final VnPayGateway gateway =
            new VnPayGateway("TMNTEST", BI_MAT, "https://pay.test/vpcpay.html", "https://spacex.test");

    private static String ky(Map<String, String> params) {
        String duLieu = new TreeMap<>(params).entrySet().stream()
                .map(e -> e.getKey() + "=" + java.net.URLEncoder.encode(e.getValue(), StandardCharsets.US_ASCII))
                .collect(Collectors.joining("&"));
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(BI_MAT.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(duLieu.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Map<String, String> thamSo(String url) {
        Map<String, String> params = new LinkedHashMap<>();
        for (String cap : URI.create(url).getRawQuery().split("&")) {
            String[] kv = cap.split("=", 2);
            params.put(kv[0], URLDecoder.decode(kv[1], StandardCharsets.UTF_8));
        }
        return params;
    }

    private static GatewayPaymentRequest yeuCau() {
        return new GatewayPaymentRequest("SXABCDEFGH", 299_000, "203.0.113.9", BAY_GIO, "Thanh toan don SXABCDEFGH");
    }

    private static Map<String, String> thongBaoHopLe() {
        Map<String, String> p = new LinkedHashMap<>();
        p.put("vnp_TmnCode", "TMNTEST");
        p.put("vnp_Amount", "29900000");
        p.put("vnp_TxnRef", "SXABCDEFGH");
        p.put("vnp_TransactionNo", "14000001");
        p.put("vnp_ResponseCode", "00");
        p.put("vnp_TransactionStatus", "00");
        p.put("vnp_SecureHash", ky(p));
        return p;
    }

    @Test
    void duongDanThanhToanCoDuThamSoVaSoTienNhanMuoiMotTram() {
        Map<String, String> params = thamSo(gateway.createPaymentUrl(yeuCau()));

        assertThat(params).containsEntry("vnp_TmnCode", "TMNTEST")
                .containsEntry("vnp_Amount", "29900000")
                .containsEntry("vnp_TxnRef", "SXABCDEFGH")
                .containsEntry("vnp_Command", "pay")
                .containsEntry("vnp_CurrCode", "VND")
                .containsEntry("vnp_IpAddr", "203.0.113.9")
                .containsEntry("vnp_ReturnUrl", "https://spacex.test/don-hang/SXABCDEFGH");
    }

    @Test
    void thoiGianTheoGioVietNamVaHanMuoiLamPhutRieng() {
        Map<String, String> params = thamSo(gateway.createPaymentUrl(yeuCau()));

        assertThat(params).containsEntry("vnp_CreateDate", "20261206150000")
                .containsEntry("vnp_ExpireDate", "20261206151500");
    }

    @Test
    void chuKyHmacSha512TinhDungTrenMoiThamSoTruCaChuKy() {
        String url = gateway.createPaymentUrl(yeuCau());
        Map<String, String> params = thamSo(url);

        String chuKy = params.remove("vnp_SecureHash");

        assertThat(chuKy).isEqualTo(ky(params));
    }

    @Test
    void khoaBiMatKhongXuatHienTrongDuongDan() {
        assertThat(gateway.createPaymentUrl(yeuCau())).doesNotContain(BI_MAT);
    }

    @Test
    void thongBaoDungChuKyThiTraVeMaDonSoTienVaMaGiaoDich() {
        var thongBao = gateway.parseNotification(thongBaoHopLe());

        assertThat(thongBao).hasValueSatisfying(n -> {
            assertThat(n.orderCode()).isEqualTo("SXABCDEFGH");
            assertThat(n.amountVnd()).isEqualTo(299_000);
            assertThat(n.transactionNo()).isEqualTo("14000001");
            assertThat(n.success()).isTrue();
        });
    }

    @Test
    void chuKyVietHoaVanDung() {
        Map<String, String> p = thongBaoHopLe();
        p.put("vnp_SecureHash", p.get("vnp_SecureHash").toUpperCase());

        assertThat(gateway.parseNotification(p)).isPresent();
    }

    @Test
    void suaSoTienSauKhiKyThiBiTuChoi() {
        Map<String, String> p = thongBaoHopLe();
        p.put("vnp_Amount", "100");

        assertThat(gateway.parseNotification(p)).isEmpty();
    }

    @Test
    void thieuChuKyHoacChuKyRongHoacSaiThiBiTuChoi() {
        Map<String, String> thieu = thongBaoHopLe();
        thieu.remove("vnp_SecureHash");
        Map<String, String> rong = thongBaoHopLe();
        rong.put("vnp_SecureHash", "");
        Map<String, String> sai = thongBaoHopLe();
        sai.put("vnp_SecureHash", "abc");

        assertThat(gateway.parseNotification(thieu)).isEmpty();
        assertThat(gateway.parseNotification(rong)).isEmpty();
        assertThat(gateway.parseNotification(sai)).isEmpty();
    }

    @Test
    void chuKyTinhBangKhoaKhacBiTuChoi() {
        VnPayGateway khac = new VnPayGateway("TMNTEST", "khoa-khac", "https://pay.test/vpcpay.html", "https://spacex.test");

        assertThat(khac.parseNotification(thongBaoHopLe())).isEmpty();
    }

    @Test
    void maTmnCodeKhacBiTuChoiDuChuKyDung() {
        Map<String, String> p = new LinkedHashMap<>(thongBaoHopLe());
        p.remove("vnp_SecureHash");
        p.put("vnp_TmnCode", "CUAHANGKHAC");
        p.put("vnp_SecureHash", ky(p));

        assertThat(gateway.parseNotification(p)).isEmpty();
    }

    @Test
    void maPhanHoiKhacKhongKhongPhaiThanhCong() {
        Map<String, String> p = thongBaoHopLe();
        p.remove("vnp_SecureHash");
        p.put("vnp_ResponseCode", "24");
        p.put("vnp_TransactionStatus", "02");
        p.put("vnp_SecureHash", ky(p));

        assertThat(gateway.parseNotification(p)).hasValueSatisfying(n -> assertThat(n.success()).isFalse());
    }

    @Test
    void soTienKhongPhaiSoThiBiTuChoi() {
        Map<String, String> p = thongBaoHopLe();
        p.remove("vnp_SecureHash");
        p.put("vnp_Amount", "abc");
        p.put("vnp_SecureHash", ky(p));

        assertThat(gateway.parseNotification(p)).isEmpty();
    }

    @Test
    void banTatKhongTaoDuongDanVaKhongNhanThongBao() {
        PaymentGateway tat = new DisabledPaymentGateway();

        assertThat(tat.enabled()).isFalse();
        assertThatThrownBy(() -> tat.createPaymentUrl(yeuCau())).isInstanceOf(PaymentGatewayUnavailableException.class);
        assertThat(tat.parseNotification(thongBaoHopLe())).isEmpty();
    }

    @Test
    void banThatBaoDaBat() {
        assertThat(gateway.enabled()).isTrue();
    }
}
