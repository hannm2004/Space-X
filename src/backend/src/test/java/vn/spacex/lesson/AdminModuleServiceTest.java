package vn.spacex.lesson;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import vn.spacex.course.CourseNotFoundException;
import vn.spacex.course.CourseRepository;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminModuleServiceTest {

    @Mock
    private CourseModuleRepository modules;

    @Mock
    private CourseRepository courses;

    @InjectMocks
    private AdminModuleService service;

    private static CourseModule moduleDaLuu(long id, long courseId, String title, int order) {
        CourseModule module = CourseModule.create(courseId, title, "", order);
        ReflectionTestUtils.setField(module, "id", id);
        return module;
    }

    @Test
    void danhSachTheoKhoaTraVeMoiModuleKemMoTa() {
        when(courses.existsById(2L)).thenReturn(true);
        when(modules.findByCourseIdOrderBySortOrderAscIdAsc(2L))
                .thenReturn(List.of(moduleDaLuu(5L, 2L, "Làm quen", 1), moduleDaLuu(6L, 2L, "Nâng cao", 2)));

        List<AdminModuleResponse> response = service.list(2L);

        assertThat(response).extracting(AdminModuleResponse::title).containsExactly("Làm quen", "Nâng cao");
        assertThat(response.get(0).courseId()).isEqualTo(2L);
    }

    @Test
    void danhSachCuaKhoaKhongTonTaiLaKhongTimThay() {
        when(courses.existsById(9L)).thenReturn(false);

        assertThatThrownBy(() -> service.list(9L)).isInstanceOf(CourseNotFoundException.class);
    }

    @Test
    void taoModuleGanVaoKhoaVaLuuMoTa() {
        when(courses.existsById(2L)).thenReturn(true);
        when(modules.saveAndFlush(any(CourseModule.class))).thenAnswer(call -> {
            CourseModule saved = call.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 5L);
            return saved;
        });

        AdminModuleResponse response = service.create(2L, new AdminModuleRequest("  Làm quen  ", "Mô tả", 1));

        assertThat(response.id()).isEqualTo(5L);
        assertThat(response.courseId()).isEqualTo(2L);
        assertThat(response.title()).isEqualTo("Làm quen");
        assertThat(response.contentMd()).isEqualTo("Mô tả");
        assertThat(response.sortOrder()).isEqualTo(1);
    }

    @Test
    void taoModuleChoKhoaKhongTonTaiThiKhongLuu() {
        when(courses.existsById(9L)).thenReturn(false);

        assertThatThrownBy(() -> service.create(9L, new AdminModuleRequest("Tên", null, 1)))
                .isInstanceOf(CourseNotFoundException.class);
        verify(modules, never()).saveAndFlush(any());
    }

    @Test
    void moTaDeTrongThiLuuChuoiRong() {
        when(courses.existsById(2L)).thenReturn(true);
        when(modules.saveAndFlush(any(CourseModule.class))).thenAnswer(call -> call.getArgument(0));

        AdminModuleResponse response = service.create(2L, new AdminModuleRequest("Tên", null, 0));

        assertThat(response.contentMd()).isEmpty();
    }

    @Test
    void suaModuleDoiTenMoTaVaThuTuNhungKhongDoiKhoa() {
        CourseModule module = moduleDaLuu(5L, 2L, "Cũ", 1);
        when(modules.findById(5L)).thenReturn(Optional.of(module));
        when(modules.saveAndFlush(module)).thenReturn(module);

        AdminModuleResponse response = service.update(5L, new AdminModuleRequest("Mới", "Mô tả mới", 7));

        assertThat(response.title()).isEqualTo("Mới");
        assertThat(response.contentMd()).isEqualTo("Mô tả mới");
        assertThat(response.sortOrder()).isEqualTo(7);
        assertThat(response.courseId()).isEqualTo(2L);
    }

    @Test
    void suaModuleKhongTonTaiLaKhongTimThay() {
        when(modules.findById(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(5L, new AdminModuleRequest("Tên", null, 1)))
                .isInstanceOf(ModuleNotFoundException.class);
    }

    // Bài thuộc module chỉ bị bỏ gán (khóa ngoại ON DELETE SET NULL), không bị xóa.
    @Test
    void xoaModuleChiXoaModule() {
        CourseModule module = moduleDaLuu(5L, 2L, "Cũ", 1);
        when(modules.findById(5L)).thenReturn(Optional.of(module));

        service.delete(5L);

        verify(modules).delete(module);
    }

    @Test
    void xoaModuleKhongTonTaiLaKhongTimThay() {
        when(modules.findById(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(5L)).isInstanceOf(ModuleNotFoundException.class);
    }
}
