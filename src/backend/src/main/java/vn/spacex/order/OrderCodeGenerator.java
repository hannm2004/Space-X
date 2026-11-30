package vn.spacex.order;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

// Mã đơn "SX" + 8 ký tự ngẫu nhiên, để người mua gõ vào nội dung chuyển khoản. Không có I, O, 0, 1 vì dễ nhầm.
// Mã không phải thứ bảo vệ đơn: quyền xem đơn kiểm theo người đăng nhập.
@Component
public class OrderCodeGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int RANDOM_LENGTH = 8;

    private final SecureRandom random = new SecureRandom();

    public String next() {
        StringBuilder code = new StringBuilder("SX");
        for (int i = 0; i < RANDOM_LENGTH; i++) {
            code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
