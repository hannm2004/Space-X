package vn.spacex.order;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;
import vn.spacex.course.Course;
import vn.spacex.course.CourseAccessType;
import vn.spacex.course.CourseRepository;
import vn.spacex.course.CourseStatus;
import vn.spacex.enrollment.EnrollmentRepository;
import vn.spacex.payment.VietQrTransfer;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Các nhánh khó tạo ra trên database thật: hai yêu cầu cùng chèn đơn, mã đơn trùng, múi giờ của máy chủ.
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    // 08:00 UTC; đồng hồ đặt múi giờ Việt Nam để chắc rằng đơn lưu giờ UTC chứ không phải giờ của máy.
    private static final Instant BAY_GIO = Instant.parse("2026-11-28T08:00:00Z");
    private static final LocalDateTime BAY_GIO_UTC = LocalDateTime.of(2026, 11, 28, 8, 0);

    @Mock
    private CourseOrderRepository orderRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;
    @Mock
    private OrderCodeGenerator codeGenerator;

    private OrderService service;

    @BeforeEach
    void dungService() {
        service = new OrderService(orderRepository, courseRepository, enrollmentRepository, codeGenerator,
                new VietQrTransfer("000000", "NGAN HANG", "0", "TEN"),
                Clock.fixed(BAY_GIO, ZoneId.of("Asia/Ho_Chi_Minh")));
        Course khoa = Course.create("excel", "Excel", null, 1);
        khoa.changeStatus(CourseStatus.PUBLISHED);
        khoa.changeAccessType(CourseAccessType.PAID);
        khoa.changeTuition(900_000);
        ReflectionTestUtils.setField(khoa, "id", 5L);
        when(courseRepository.findById(5L)).thenReturn(Optional.of(khoa));
    }

    @Test
    void taoDonTheoGioUtcSauKhiDaChoHetHanDonCu() {
        when(orderRepository.findByUserIdAndCourseIdAndStatus(3L, 5L, OrderStatus.PENDING_PAYMENT))
                .thenReturn(Optional.empty());
        when(codeGenerator.next()).thenReturn("SXAB23CD45");
        when(orderRepository.saveAndFlush(any(CourseOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        OrderService.Placed ketQua = service.place(3L, 5L);

        assertThat(ketQua.created()).isTrue();
        assertThat(ketQua.order().amountVnd()).isEqualTo(900_000);
        assertThat(ketQua.order().createdAt()).isEqualTo(BAY_GIO);
        assertThat(ketQua.order().expiresAt()).isEqualTo(BAY_GIO.plusSeconds(24 * 3600));
        InOrder thuTu = inOrder(orderRepository);
        thuTu.verify(orderRepository).expirePending(BAY_GIO_UTC);
        thuTu.verify(orderRepository).findByUserIdAndCourseIdAndStatus(3L, 5L, OrderStatus.PENDING_PAYMENT);
        thuTu.verify(orderRepository).saveAndFlush(any(CourseOrder.class));
    }

    @Test
    void yeuCauKhacVuaTaoDonThiTraVeDonDo() {
        CourseOrder daCo = CourseOrder.create("SXDACX2345", 3, 5, 900_000, BAY_GIO_UTC);
        when(orderRepository.findByUserIdAndCourseIdAndStatus(3L, 5L, OrderStatus.PENDING_PAYMENT))
                .thenReturn(Optional.empty(), Optional.of(daCo));
        when(codeGenerator.next()).thenReturn("SXAB23CD45");
        when(orderRepository.saveAndFlush(any(CourseOrder.class)))
                .thenThrow(new DataIntegrityViolationException("uk_orders_one_pending"));

        OrderService.Placed ketQua = service.place(3L, 5L);

        assertThat(ketQua.created()).isFalse();
        assertThat(ketQua.order().code()).isEqualTo("SXDACX2345");
    }

    @Test
    void maDonTrungThiSinhMaKhac() {
        when(orderRepository.findByUserIdAndCourseIdAndStatus(3L, 5L, OrderStatus.PENDING_PAYMENT))
                .thenReturn(Optional.empty());
        when(codeGenerator.next()).thenReturn("SXTRUNG222", "SXKHAC3333");
        when(orderRepository.saveAndFlush(any(CourseOrder.class)))
                .thenThrow(new DataIntegrityViolationException("uk_orders_code"))
                .thenAnswer(inv -> inv.getArgument(0));

        assertThat(service.place(3L, 5L).order().code()).isEqualTo("SXKHAC3333");
    }

    @Test
    void chenLoiMaiThiNemLoiChuKhongLapVoHan() {
        when(orderRepository.findByUserIdAndCourseIdAndStatus(3L, 5L, OrderStatus.PENDING_PAYMENT))
                .thenReturn(Optional.empty());
        when(codeGenerator.next()).thenReturn("SXAB23CD45");
        when(orderRepository.saveAndFlush(any(CourseOrder.class)))
                .thenThrow(new DataIntegrityViolationException("loi khac"));

        assertThatThrownBy(() -> service.place(3L, 5L)).isInstanceOf(DataIntegrityViolationException.class);
        verify(orderRepository, times(3)).saveAndFlush(any(CourseOrder.class));
    }
}
