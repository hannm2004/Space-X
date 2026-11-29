package vn.spacex.agent;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class PersonalDataMaskerTest {

    @ParameterizedTest
    @ValueSource(strings = {"0901234567", "090 123 4567", "090.123.4567", "090-123-4567", "+84901234567",
            "+84 90 123 45 67", "84901234567", "02838123456"})
    void cheSoDienThoai(String so) {
        String ket = PersonalDataMasker.mask("Gọi mình số " + so + " nhé");

        assertThat(ket).isEqualTo("Gọi mình số [số điện thoại] nhé");
    }

    @ParameterizedTest
    @ValueSource(strings = {"an@example.com", "an.nguyen+hoc@mail.example.vn", "AN_01@EXAMPLE.ORG"})
    void cheEmail(String email) {
        assertThat(PersonalDataMasker.mask("Email của mình là " + email + "."))
                .isEqualTo("Email của mình là [email].");
    }

    // Giá, số giờ, năm và mã đơn không phải số điện thoại: che nhầm thì câu hỏi mất nghĩa.
    @ParameterizedTest
    @ValueSource(strings = {"Khóa dưới 1500000 đồng", "Học 40 giờ trong 2026", "Giá 1.500.000 đ",
            "Đơn SXABCDEFGH", "Mạng IPv4 có 4294967296 địa chỉ", "Bài 0 đến bài 10"})
    void khongCheSoKhac(String cau) {
        assertThat(PersonalDataMasker.mask(cau)).isEqualTo(cau);
    }

    @Test
    void cheNhieuMucTrongMotCau() {
        assertThat(PersonalDataMasker.mask("0901234567 hoặc an@example.com, 0912345678"))
                .isEqualTo("[số điện thoại] hoặc [email], [số điện thoại]");
    }
}
