package vn.spacex.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.spacex.course.Course;
import vn.spacex.course.CourseRepository;
import vn.spacex.email.EmailMessage;
import vn.spacex.email.EmailSendException;
import vn.spacex.email.EmailSender;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

// Thư báo cho quản trị khi có đơn được thanh toán. Không mang thông tin của người mua.
@ExtendWith(MockitoExtension.class)
class AdminPaymentMailerTest {

    @Mock
    private CourseOrderRepository orderRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private EmailSender emailSender;

    private static final OrderPaidEvent SU_KIEN = new OrderPaidEvent("SXABCDEFGH", 7L, 3L);

    private AdminPaymentMailer mailer(String nguoiNhan) {
        return new AdminPaymentMailer(orderRepository, courseRepository, emailSender, nguoiNhan, "https://trang.test");
    }

    private void coDonVaKhoa() {
        CourseOrder order = mock(CourseOrder.class);
        when(order.getAmountVnd()).thenReturn(499000L);
        // Database lưu giờ UTC; thư hiện giờ Việt Nam.
        when(order.getPaidAt()).thenReturn(LocalDateTime.of(2026, 12, 21, 14, 6));
        when(orderRepository.findByCode("SXABCDEFGH")).thenReturn(Optional.of(order));
        Course course = mock(Course.class);
        when(course.getTitle()).thenReturn("Excel văn phòng");
        when(courseRepository.findById(3L)).thenReturn(Optional.of(course));
    }

    @Test
    void guiToiDiaChiQuanTriKemMaDonTenKhoaVaSoTien() {
        coDonVaKhoa();

        mailer(" quantri@example.com ").onOrderPaid(SU_KIEN);

        ArgumentCaptor<EmailMessage> thu = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailSender).send(thu.capture());
        assertThat(thu.getValue().to()).isEqualTo("quantri@example.com");
        assertThat(thu.getValue().subject()).contains("SXABCDEFGH");
        assertThat(thu.getValue().text()).contains("SXABCDEFGH").contains("Excel văn phòng").contains("499.000 đ");
    }

    @Test
    void banHtmlCoSoTienGioVietNamVaNutMoTrangDonHang() {
        coDonVaKhoa();

        mailer("quantri@example.com").onOrderPaid(SU_KIEN);

        ArgumentCaptor<EmailMessage> thu = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailSender).send(thu.capture());
        assertThat(thu.getValue().html()).contains("SXABCDEFGH", "Excel văn phòng", "499.000 đ",
                "21:06 21/12/2026", "href=\"https://trang.test/quan-tri/don-hang\"");
    }

    @Test
    void chuaDatDiaChiNhanThiKhongLamGi() {
        mailer("  ").onOrderPaid(SU_KIEN);

        verifyNoInteractions(emailSender, orderRepository, courseRepository);
    }

    @Test
    void guiThuLoiThiKhongNemRaNgoai() {
        coDonVaKhoa();
        doThrow(new EmailSendException("Resend trả mã 500")).when(emailSender).send(any());

        assertThatCode(() -> mailer("quantri@example.com").onOrderPaid(SU_KIEN)).doesNotThrowAnyException();
    }

    @Test
    void khongTimThayDonThiBoQua() {
        when(orderRepository.findByCode("SXABCDEFGH")).thenReturn(Optional.empty());

        assertThatCode(() -> mailer("quantri@example.com").onOrderPaid(SU_KIEN)).doesNotThrowAnyException();

        verifyNoInteractions(emailSender);
    }
}
