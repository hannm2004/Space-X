package vn.spacex.common.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Collections;
import java.util.Enumeration;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;

// Địa chỉ người gọi cho các giới hạn số lần (đăng nhập, chat). X-Forwarded-For do người gọi đặt được phần đứng trước;
// chỉ các mục do proxy tin cậy nối vào CUỐI mới đáng tin, nên đếm từ bên phải theo số proxy tin cậy.
class ClientIpResolverTest {

    private static final String PROXY = "10.0.0.5";

    @Test
    void motProxyTinCayLayDiaChiCuoiCungVaBoQuaPhanDoNguoiGoiTuBia() {
        assertThat(ClientIpResolver.pick(PROXY, List.of("9.9.9.9, 1.1.1.1, 203.0.113.9"), 1))
                .isEqualTo("203.0.113.9");
    }

    @Test
    void khongCoHeaderThiDungDiaChiKetNoi() {
        assertThat(ClientIpResolver.pick(PROXY, List.of(), 1)).isEqualTo(PROXY);
    }

    @Test
    void khongTinProxyNaoThiBoQuaHeader() {
        assertThat(ClientIpResolver.pick(PROXY, List.of("203.0.113.9"), 0)).isEqualTo(PROXY);
    }

    @Test
    void haiProxyTinCayLayDiaChiThuHaiTuPhai() {
        assertThat(ClientIpResolver.pick(PROXY, List.of("9.9.9.9, 203.0.113.9, 172.16.0.1"), 2))
                .isEqualTo("203.0.113.9");
    }

    // Có thể ai đó gọi thẳng vào ứng dụng, không qua đủ số proxy: không được tin một giá trị do họ tự đặt.
    @Test
    void headerNganHonSoProxyTinCayThiDungDiaChiKetNoiChuKhongTinGiaTri() {
        assertThat(ClientIpResolver.pick(PROXY, List.of("203.0.113.9"), 2)).isEqualTo(PROXY);
    }

    @Test
    void nhieuDongHeaderDuocNoiTheoThuTuNhanDuoc() {
        assertThat(ClientIpResolver.pick(PROXY, List.of("9.9.9.9", "203.0.113.9"), 1)).isEqualTo("203.0.113.9");
    }

    @Test
    void khoangTrangVaPhanTuRongBiBo() {
        assertThat(ClientIpResolver.pick(PROXY, List.of(" 9.9.9.9 ,, 203.0.113.9 , "), 1))
                .isEqualTo("203.0.113.9");
    }

    @ParameterizedTest
    @ValueSource(strings = {"khong-phai-ip", "<script>alert(1)</script>", "1.2.3", "999.1.1.1", "1.2.3.4:8080",
            "1.2.3.4 5.6.7.8", "unknown", "a:b:c:zz"})
    void mucCuoiKhongPhaiDiaChiHopLeThiDungDiaChiKetNoi(String xau) {
        assertThat(ClientIpResolver.pick(PROXY, List.of("9.9.9.9, " + xau), 1)).isEqualTo(PROXY);
    }

    @Test
    void xauQuaDaiKhongDuocDungLamKhoaDem() {
        assertThat(ClientIpResolver.pick(PROXY, List.of("1.1.1.1, " + "1".repeat(300)), 1)).isEqualTo(PROXY);
    }

    @ParameterizedTest
    @ValueSource(strings = {"2001:db8::1", "::1", "fe80::1ff:fe23:4567:890a", "::ffff:203.0.113.9"})
    void diaChiIpv6HopLeDuocChapNhan(String diaChi) {
        assertThat(ClientIpResolver.pick(PROXY, List.of("9.9.9.9, " + diaChi), 1)).isEqualTo(diaChi);
    }

    @Test
    void soProxyAmThiBaoLoi() {
        assertThatThrownBy(() -> new ClientIpResolver(-1)).isInstanceOf(IllegalArgumentException.class);
    }

    // Bộ lọc chuyển tiếp của Spring thay địa chỉ bằng mục ĐẦU TIÊN (giả được) và giấu header; phải đọc từ request gốc.
    @Test
    void docTuRequestGocBoQuaCacLopBoCuaBoLocChuyenTiep() {
        MockHttpServletRequest goc = new MockHttpServletRequest();
        goc.setRemoteAddr(PROXY);
        goc.addHeader("X-Forwarded-For", "9.9.9.9");
        goc.addHeader("X-Forwarded-For", "203.0.113.9");
        HttpServletRequest daGiauHeader = new HttpServletRequestWrapper(goc) {
            @Override
            public String getHeader(String name) {
                return null;
            }

            @Override
            public Enumeration<String> getHeaders(String name) {
                return Collections.emptyEnumeration();
            }

            @Override
            public String getRemoteAddr() {
                return "9.9.9.9";
            }
        };
        HttpServletRequest nhieuLop = new HttpServletRequestWrapper(new HttpServletRequestWrapper(daGiauHeader));

        assertThat(new ClientIpResolver(1).of(nhieuLop)).isEqualTo("203.0.113.9");
    }
}
