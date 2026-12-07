package vn.spacex.order;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.spacex.course.Course;
import vn.spacex.course.CourseRepository;
import vn.spacex.email.EmailMessage;
import vn.spacex.email.EmailSendException;
import vn.spacex.email.EmailSender;
import vn.spacex.user.User;
import vn.spacex.user.UserRepository;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Thư xác nhận đơn: gửi sau khi đơn đã PAID; lỗi gửi chỉ ghi log, không làm hỏng thanh toán.
@ExtendWith(MockitoExtension.class)
class OrderPaidMailerTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private EmailSender emailSender;

    @InjectMocks
    private OrderPaidMailer mailer;

    private static final OrderPaidEvent SU_KIEN = new OrderPaidEvent("SXABCDEFGH", 7L, 3L);

    private void coNguoiMuaVaKhoa() {
        User user = mock(User.class);
        when(user.getEmail()).thenReturn("hocvien@example.com");
        when(user.getDisplayName()).thenReturn("Học viên A");
        when(userRepository.findById(7L)).thenReturn(Optional.of(user));
        Course course = mock(Course.class);
        when(course.getTitle()).thenReturn("Excel văn phòng");
        when(courseRepository.findById(3L)).thenReturn(Optional.of(course));
    }

    @Test
    void guiThuChoDungNguoiMuaKemTenKhoaVaMaDon() {
        coNguoiMuaVaKhoa();

        mailer.onOrderPaid(SU_KIEN);

        ArgumentCaptor<EmailMessage> thu = ArgumentCaptor.forClass(EmailMessage.class);
        verify(emailSender).send(thu.capture());
        assertThat(thu.getValue().to()).isEqualTo("hocvien@example.com");
        assertThat(thu.getValue().subject()).contains("Excel văn phòng");
        assertThat(thu.getValue().text()).contains("Học viên A").contains("Excel văn phòng").contains("SXABCDEFGH");
    }

    @Test
    void guiThuLoiThiKhongNemRaNgoai() {
        coNguoiMuaVaKhoa();
        doThrow(new EmailSendException("Resend trả mã 500")).when(emailSender).send(any());

        assertThatCode(() -> mailer.onOrderPaid(SU_KIEN)).doesNotThrowAnyException();
    }

    @Test
    void nguoiMuaKhongConThiBoQuaKhongGui() {
        when(userRepository.findById(7L)).thenReturn(Optional.empty());

        assertThatCode(() -> mailer.onOrderPaid(SU_KIEN)).doesNotThrowAnyException();

        verify(emailSender, never()).send(any());
    }
}
