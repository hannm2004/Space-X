package vn.spacex.common.time;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.time.Clock;

// Đồng hồ là một bean để test thay bằng đồng hồ cố định, không phải chờ hay so sánh với giờ thật. Cũng là nơi bật các
// tác vụ định kỳ (@Scheduled), hiện có một việc: hết hạn đơn chờ thanh toán (OrderExpiryJob).
@Configuration
@EnableScheduling
public class ClockConfig {

    @Bean
    Clock clock() {
        return Clock.systemDefaultZone();
    }
}
