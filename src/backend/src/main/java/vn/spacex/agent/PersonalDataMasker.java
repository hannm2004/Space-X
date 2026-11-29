package vn.spacex.agent;

import java.util.regex.Pattern;

// Che email và số điện thoại người dùng tự gõ, trước khi chữ rời máy chủ sang nhà cung cấp AI (CLAUDE.md).
public final class PersonalDataMasker {

    private static final Pattern EMAIL = Pattern.compile("[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+");
    // Số Việt Nam: bắt đầu bằng 0, 84 hoặc +84 rồi thêm 9 đến 10 chữ số, có thể cách nhau bằng dấu cách, chấm, gạch.
    // Không bắt đầu giữa một dãy số khác, nên giá tiền và con số dài không bị che nhầm.
    private static final Pattern PHONE = Pattern.compile(
            "(?<![\\p{L}\\p{N}+])(?:\\+84|84|0)(?:[ .-]?\\d){9,10}(?!\\d)");

    private PersonalDataMasker() {
    }

    public static String mask(String text) {
        String noEmail = EMAIL.matcher(text).replaceAll("[email]");
        return PHONE.matcher(noEmail).replaceAll("[số điện thoại]");
    }
}
