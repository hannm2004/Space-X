package vn.spacex.common.web;

import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletRequestWrapper;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;
import java.util.regex.Pattern;

// Địa chỉ người gọi cho các giới hạn số lần (đăng nhập sai, chat). Sau proxy, địa chỉ kết nối là của proxy; địa chỉ thật
// nằm trong X-Forwarded-For. Nhưng người gọi tự đặt được phần ĐỨNG TRƯỚC của header, chỉ mục proxy tin cậy nối vào CUỐI là
// thật. Vì vậy đếm từ bên phải theo số proxy tin cậy (app.proxy.trusted-hops), không bao giờ lấy mục đầu tiên.
//
// Bộ lọc chuyển tiếp của Spring (server.forward-headers-strategy=framework, cần để cookie có Secure sau proxy) thay địa
// chỉ kết nối bằng mục ĐẦU TIÊN của header (giả được) và giấu header khỏi mã phía sau. Nên đọc từ request gốc của Tomcat,
// bên dưới các lớp bọc.
@Component
public class ClientIpResolver {

    private static final String FORWARDED_FOR = "X-Forwarded-For";
    // Dài nhất của một địa chỉ IPv6 dạng chữ; giá trị dài hơn chắc chắn không phải địa chỉ.
    private static final int MAX_ADDRESS_LENGTH = 45;
    private static final Pattern IPV4 = Pattern.compile(
            "(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)");
    private static final Pattern IPV6_CHARACTERS = Pattern.compile("[0-9A-Fa-f:.]+");

    private final int trustedHops;

    public ClientIpResolver(@Value("${app.proxy.trusted-hops}") int trustedHops) {
        if (trustedHops < 0) {
            throw new IllegalArgumentException("Số proxy tin cậy (app.proxy.trusted-hops) không được âm");
        }
        this.trustedHops = trustedHops;
    }

    public String of(HttpServletRequest request) {
        HttpServletRequest raw = unwrap(request);
        Enumeration<String> lines = raw.getHeaders(FORWARDED_FOR);
        List<String> forwardedFor = lines == null ? List.of() : Collections.list(lines);
        return pick(raw.getRemoteAddr(), forwardedFor, trustedHops);
    }

    private static HttpServletRequest unwrap(HttpServletRequest request) {
        ServletRequest current = request;
        while (current instanceof ServletRequestWrapper wrapper) {
            current = wrapper.getRequest();
        }
        return current instanceof HttpServletRequest http ? http : request;
    }

    // peer là địa chỉ kết nối trực tiếp; forwardedFor là các dòng X-Forwarded-For theo thứ tự nhận. Chuỗi địa chỉ đầy đủ là
    // các mục của header rồi tới peer; trustedHops mục cuối là proxy tin cậy, địa chỉ người gọi đứng ngay trước chúng.
    // Không lấy được địa chỉ hợp lệ (header ngắn hơn số proxy, giá trị lạ) thì dùng peer: không bao giờ tin giá trị giả.
    static String pick(String peer, List<String> forwardedFor, int trustedHops) {
        if (trustedHops == 0) {
            return peer;
        }
        List<String> chain = new ArrayList<>();
        for (String line : forwardedFor) {
            for (String part : line.split(",")) {
                String entry = part.trim();
                if (!entry.isEmpty()) {
                    chain.add(entry);
                }
            }
        }
        chain.add(peer);
        int index = chain.size() - 1 - trustedHops;
        if (index < 0) {
            return peer;
        }
        String candidate = chain.get(index);
        return isAddress(candidate) ? candidate : peer;
    }

    // Chỉ để làm khóa đếm: loại giá trị rác và chuỗi dài ngay từ cửa vào.
    private static boolean isAddress(String value) {
        if (value.length() > MAX_ADDRESS_LENGTH) {
            return false;
        }
        if (IPV4.matcher(value).matches()) {
            return true;
        }
        if (!value.contains(":") || !IPV6_CHARACTERS.matcher(value).matches()) {
            return false;
        }
        try {
            // Chuỗi có dấu hai chấm chỉ được phân tích như địa chỉ IPv6, không tra DNS.
            InetAddress.getByName(value);
            return true;
        } catch (UnknownHostException e) {
            return false;
        }
    }
}
