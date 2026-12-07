package vn.spacex.lesson;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.common.error.GlobalExceptionHandler;
import vn.spacex.common.security.SecurityConfig;
import vn.spacex.course.CourseNotFoundException;
import vn.spacex.user.Role;

import java.util.List;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminModuleController.class)
@Import({SecurityConfig.class, GlobalExceptionHandler.class})
class AdminModuleControllerTest {

    private static final String BODY_HOP_LE = """
            {"title":"Làm quen","contentMd":"Mô tả ngắn","sortOrder":1}""";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AdminModuleService service;

    private static AppUserDetails admin() {
        return new AppUserDetails(1L, "admin@example.com", null, "Quản trị viên", Role.ADMIN, true);
    }

    private static AppUserDetails hocVien() {
        return new AppUserDetails(7L, "hv@example.com", null, "Học viên", Role.LEARNER, true);
    }

    private static AdminModuleResponse module() {
        return new AdminModuleResponse(5L, 2L, "Làm quen", "Mô tả ngắn", 1);
    }

    @Test
    void hocVienGoiMoiThaoTacBi403VaServiceKhongDuocGoi() throws Exception {
        mockMvc.perform(get("/api/admin/courses/2/modules").with(user(hocVien()))).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/courses/2/modules").with(user(hocVien())).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(BODY_HOP_LE)).andExpect(status().isForbidden());
        mockMvc.perform(put("/api/admin/modules/5").with(user(hocVien())).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(BODY_HOP_LE)).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/admin/modules/5").with(user(hocVien())).with(csrf()))
                .andExpect(status().isForbidden());

        verifyNoInteractions(service);
    }

    @Test
    void khachChuaDangNhapBi401() throws Exception {
        mockMvc.perform(get("/api/admin/courses/2/modules")).andExpect(status().isUnauthorized());

        verifyNoInteractions(service);
    }

    @Test
    void ghiKhongCoCsrfBiTuChoi() throws Exception {
        mockMvc.perform(post("/api/admin/courses/2/modules").with(user(admin()))
                .contentType(MediaType.APPLICATION_JSON).content(BODY_HOP_LE)).andExpect(status().isForbidden());

        verifyNoInteractions(service);
    }

    @Test
    void adminXemDanhSachModuleCuaKhoa() throws Exception {
        when(service.list(2L)).thenReturn(List.of(module()));

        mockMvc.perform(get("/api/admin/courses/2/modules").with(user(admin())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Làm quen"))
                .andExpect(jsonPath("$[0].contentMd").value("Mô tả ngắn"));
    }

    @Test
    void adminTaoModuleNhan201VaKhoaLayTuDuongDan() throws Exception {
        when(service.create(anyLong(), any(AdminModuleRequest.class))).thenReturn(module());

        mockMvc.perform(post("/api/admin/courses/2/modules").with(user(admin())).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY_HOP_LE))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5));

        verify(service).create(2L, new AdminModuleRequest("Làm quen", "Mô tả ngắn", 1));
    }

    @Test
    void tenTrongBi400VaServiceKhongDuocGoi() throws Exception {
        mockMvc.perform(post("/api/admin/courses/2/modules").with(user(admin())).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"title":"   ","sortOrder":1}"""))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void thuTuAmBi400() throws Exception {
        mockMvc.perform(put("/api/admin/modules/5").with(user(admin())).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("""
                                {"title":"Làm quen","sortOrder":-1}"""))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void khoaKhongTonTaiBi404() throws Exception {
        doThrow(new CourseNotFoundException()).when(service).list(9L);

        mockMvc.perform(get("/api/admin/courses/9/modules").with(user(admin())))
                .andExpect(status().isNotFound());
    }

    @Test
    void suaModuleKhongTonTaiBi404() throws Exception {
        when(service.update(anyLong(), any(AdminModuleRequest.class))).thenThrow(new ModuleNotFoundException());

        mockMvc.perform(put("/api/admin/modules/99").with(user(admin())).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(BODY_HOP_LE))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Không tìm thấy module"));
    }

    @Test
    void xoaModuleNhan204() throws Exception {
        mockMvc.perform(delete("/api/admin/modules/5").with(user(admin())).with(csrf()))
                .andExpect(status().isNoContent());

        verify(service).delete(5L);
    }
}
