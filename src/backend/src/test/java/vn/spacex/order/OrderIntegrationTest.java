package vn.spacex.order;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import vn.spacex.auth.AppUserDetails;
import vn.spacex.support.CourseRows;
import vn.spacex.user.Role;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.function.IntFunction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Luồng mua khóa không cần cổng (D40, B2) qua HTTP trên MySQL 8.4 thật: tạo đơn, chuyển khoản, Admin xác nhận tay,
// học viên đọc được bài.
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class OrderIntegrationTest {

    @Container
    static final MySQLContainer mysql = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void cauHinhDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
    }

    private static final long HOC_PHI = 1_500_000;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    private long admin;
    private long hocSinh;
    private long nguoiKhac;
    private long khoaTraPhi;

    @BeforeEach
    void dungDuLieu() {
        for (String bang : List.of("payment_events", "payments", "orders", "enrollments", "lesson_progress",
                "lessons", "courses", "users")) {
            jdbc.update("DELETE FROM " + bang);
        }
        admin = themNguoiDung("quantri@example.com", "Quản trị", "ADMIN");
        hocSinh = themNguoiDung("an@example.com", "Học sinh An", "LEARNER");
        nguoiKhac = themNguoiDung("binh@example.com", "Học sinh Bình", "LEARNER");
        khoaTraPhi = themKhoa("excel-nang-cao", "PAID", "PUBLISHED", HOC_PHI);
        jdbc.update("""
                INSERT INTO lessons (course_id, created_by, slug, title, summary, content_md, status, sort_order)
                VALUES (?, ?, 'ham-vlookup', 'Hàm VLOOKUP', 'tom tat', 'noi dung', 'PUBLISHED', 1)""",
                khoaTraPhi, admin);
    }

    private long themNguoiDung(String email, String ten, String vaiTro) {
        jdbc.update("""
                INSERT INTO users (email, password_hash, display_name, role, auth_provider, enabled)
                VALUES (?, 'khong-dung-de-dang-nhap', ?, ?, 'LOCAL', 1)""", email, ten, vaiTro);
        return jdbc.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private long themKhoa(String slug, String loai, String trangThai, long hocPhi) {
        long id = CourseRows.insert(jdbc, slug, "Khóa " + slug, null, 1);
        jdbc.update("UPDATE courses SET access_type = ?, status = ?, tuition_vnd = ? WHERE id = ?",
                loai, trangThai, hocPhi, id);
        return id;
    }

    private static RequestPostProcessor nguoiHoc(long id) {
        return user(new AppUserDetails(id, "u" + id + "@example.com", null, "Học sinh", Role.LEARNER, true));
    }

    private RequestPostProcessor quanTri() {
        return user(new AppUserDetails(admin, "quantri@example.com", null, "Quản trị", Role.ADMIN, true));
    }

    private ResultActions taoDon(long nguoiDung, long khoaId) throws Exception {
        return mockMvc.perform(post("/api/orders").with(nguoiHoc(nguoiDung)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":" + khoaId + "}"));
    }

    // Tạo đơn mới và trả mã đơn.
    private String maDonMoi(long nguoiDung, long khoaId) throws Exception {
        return doc(taoDon(nguoiDung, khoaId).andExpect(status().isCreated()), "$.code");
    }

    private static <T> T doc(ResultActions ketQua, String duongDan) throws Exception {
        return JsonPath.read(ketQua.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8), duongDan);
    }

    private long idDon(String ma) {
        return jdbc.queryForObject("SELECT id FROM orders WHERE code = ?", Long.class, ma);
    }

    private String trangThaiDon(String ma) {
        return jdbc.queryForObject("SELECT status FROM orders WHERE code = ?", String.class, ma);
    }

    private int dem(String bang) {
        return jdbc.queryForObject("SELECT COUNT(*) FROM " + bang, Integer.class);
    }

    // Đẩy hạn về quá khứ thay vì chờ 24 giờ.
    private void choQuaHan(String ma) {
        jdbc.update("UPDATE orders SET expires_at = '2000-01-01 00:00:00' WHERE code = ?", ma);
    }

    private ResultActions xacNhan(long donId, String maGiaoDich) throws Exception {
        return mockMvc.perform(post("/api/admin/orders/" + donId + "/confirm").with(quanTri()).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"reference\":\"" + maGiaoDich + "\"}"));
    }

    private ResultActions hoanTien(long donId, String maGiaoDich) throws Exception {
        return mockMvc.perform(post("/api/admin/orders/" + donId + "/refund").with(quanTri()).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"reference\":\"" + maGiaoDich + "\"}"));
    }

    private String trangThaiGhiDanh() {
        return jdbc.queryForObject("SELECT status FROM enrollments", String.class);
    }

    private int ketQuaDocBai(long nguoiDung) throws Exception {
        return mockMvc.perform(get("/api/lessons/ham-vlookup").with(nguoiHoc(nguoiDung)))
                .andReturn().getResponse().getStatus();
    }

    @Test
    void muaTronLuongKhongCanCong() throws Exception {
        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(404);
        String ma = maDonMoi(hocSinh, khoaTraPhi);

        xacNhan(idDon(ma), "FT26112700001")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.paidAt").isNotEmpty())
                .andExpect(jsonPath("$.needsRefund").value(false));

        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
        assertThat(ketQuaDocBai(nguoiKhac)).isEqualTo(404);
        assertThat(jdbc.queryForMap("SELECT user_id, course_id, status, source, granted_by FROM enrollments"))
                .containsEntry("user_id", hocSinh).containsEntry("course_id", khoaTraPhi)
                .containsEntry("status", "ACTIVE").containsEntry("source", "ORDER").containsEntry("granted_by", null);
        assertThat(jdbc.queryForMap(
                "SELECT order_id, method, amount_vnd, reference, confirmed_by, needs_refund FROM payments"))
                .containsEntry("order_id", idDon(ma)).containsEntry("method", "VIETQR")
                .containsEntry("amount_vnd", HOC_PHI).containsEntry("reference", "FT26112700001")
                .containsEntry("confirmed_by", admin).containsEntry("needs_refund", false);
        assertThat(jdbc.queryForMap("SELECT order_id, source, result, actor_id FROM payment_events"))
                .containsEntry("order_id", idDon(ma)).containsEntry("source", "ADMIN")
                .containsEntry("result", "CONFIRMED").containsEntry("actor_id", admin);
        mockMvc.perform(get("/api/orders/" + ma).with(nguoiHoc(hocSinh)))
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.transfer").doesNotExist());
    }

    @Test
    void khachKhongTaoVaKhongXemDonDuoc() throws Exception {
        mockMvc.perform(post("/api/orders").with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"courseId\":" + khoaTraPhi + "}")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/orders")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/orders/SXABCDEFGH")).andExpect(status().isUnauthorized());
        assertThat(dem("orders")).isZero();
    }

    @Test
    void thieuCsrfThiKhongTaoVaKhongXacNhanDuoc() throws Exception {
        mockMvc.perform(post("/api/orders").with(nguoiHoc(hocSinh)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"courseId\":" + khoaTraPhi + "}")).andExpect(status().isForbidden());
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        mockMvc.perform(post("/api/admin/orders/" + idDon(ma) + "/confirm").with(quanTri())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reference\":\"FT1\"}"))
                .andExpect(status().isForbidden());
        assertThat(trangThaiDon(ma)).isEqualTo("PENDING_PAYMENT");
    }

    @Test
    void serverChotGiaVaBoQuaMoiThuTrinhDuyetGuiThem() throws Exception {
        ResultActions ketQua = mockMvc.perform(post("/api/orders").with(nguoiHoc(hocSinh)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseId\":" + khoaTraPhi + ",\"amountVnd\":1,\"userId\":" + nguoiKhac
                                + ",\"status\":\"PAID\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_PAYMENT"))
                .andExpect(jsonPath("$.amountVnd").value((int) HOC_PHI))
                .andExpect(jsonPath("$.courseId").value((int) khoaTraPhi))
                .andExpect(jsonPath("$.courseSlug").value("excel-nang-cao"))
                .andExpect(jsonPath("$.courseTitle").value("Khóa excel-nang-cao"))
                .andExpect(jsonPath("$.paidAt").doesNotExist());

        String ma = doc(ketQua, "$.code");
        assertThat(ma).matches("SX[A-HJ-NP-Z2-9]{8}");
        assertThat(jdbc.queryForObject("SELECT user_id FROM orders WHERE code = ?", Long.class, ma))
                .isEqualTo(hocSinh);
        // Thời điểm trả về là UTC có hậu tố Z, nên đúng giờ dù trình duyệt và server khác múi giờ.
        Instant taoLuc = Instant.parse(OrderIntegrationTest.<String>doc(ketQua, "$.createdAt"));
        Instant hetHan = Instant.parse(OrderIntegrationTest.<String>doc(ketQua, "$.expiresAt"));
        assertThat(Duration.between(taoLuc, hetHan)).isEqualTo(Duration.ofHours(24));
        assertThat(Duration.between(taoLuc, Instant.now()).abs()).isLessThan(Duration.ofMinutes(5));
    }

    @Test
    void donDangChoKemThongTinChuyenKhoanDungSoTienVaNoiDungLaMaDon() throws Exception {
        ResultActions ketQua = taoDon(hocSinh, khoaTraPhi).andExpect(status().isCreated());
        String ma = doc(ketQua, "$.code");

        ketQua.andExpect(jsonPath("$.transfer.amountVnd").value((int) HOC_PHI))
                .andExpect(jsonPath("$.transfer.content").value(ma))
                // Mặc định là tài khoản hư cấu, mã ngân hàng không có thật: không ai chuyển tiền thật được.
                .andExpect(jsonPath("$.transfer.accountNumber").value("0000000000"))
                .andExpect(jsonPath("$.transfer.accountName").value("TRUNG TAM TIN HOC SPACE-X"))
                .andExpect(jsonPath("$.transfer.bankName").value("NGAN HANG THU NGHIEM"));
        assertThat(OrderIntegrationTest.<String>doc(ketQua, "$.transfer.qrPayload"))
                .startsWith("000201010212").contains("0006000000", "54071500000", ma);
    }

    @Test
    void goiLaiKhiDangChoThanhToanTraVeDonCuVaGiuGiaCu() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        jdbc.update("UPDATE courses SET tuition_vnd = 2000000 WHERE id = ?", khoaTraPhi);

        taoDon(hocSinh, khoaTraPhi)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(ma))
                .andExpect(jsonPath("$.amountVnd").value((int) HOC_PHI));
        assertThat(dem("orders")).isEqualTo(1);
    }

    @Test
    void donQuaHanThanhExpiredVaLanMuaSauTaoDonMoiTheoGiaMoi() throws Exception {
        String cu = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(cu);
        jdbc.update("UPDATE courses SET tuition_vnd = 2000000 WHERE id = ?", khoaTraPhi);

        String moi = doc(taoDon(hocSinh, khoaTraPhi).andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountVnd").value(2_000_000)), "$.code");

        assertThat(moi).isNotEqualTo(cu);
        assertThat(trangThaiDon(cu)).isEqualTo("EXPIRED");
    }

    @Test
    void docDanhSachHayMotDonQuaHanThiThayExpiredVaKhongConThongTinChuyenKhoan() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(ma);
        mockMvc.perform(get("/api/orders").with(nguoiHoc(hocSinh)))
                .andExpect(jsonPath("$[0].status").value("EXPIRED"))
                .andExpect(jsonPath("$[0].transfer").doesNotExist());
        assertThat(trangThaiDon(ma)).isEqualTo("EXPIRED");

        String maKhac = maDonMoi(nguoiKhac, khoaTraPhi);
        choQuaHan(maKhac);
        mockMvc.perform(get("/api/orders/" + maKhac).with(nguoiHoc(nguoiKhac)))
                .andExpect(jsonPath("$.status").value("EXPIRED"));
    }

    @Test
    void moiNguoiChiThayDonCuaMinh() throws Exception {
        String cuaAn = maDonMoi(hocSinh, khoaTraPhi);
        String cuaBinh = maDonMoi(nguoiKhac, khoaTraPhi);

        mockMvc.perform(get("/api/orders").with(nguoiHoc(hocSinh)))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].code").value(cuaAn));
        mockMvc.perform(get("/api/orders/" + cuaBinh).with(nguoiHoc(hocSinh)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Không tìm thấy đơn hàng"));
        mockMvc.perform(get("/api/orders/SXKHONGCO2").with(nguoiHoc(hocSinh)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Không tìm thấy đơn hàng"));
    }

    @Test
    void donCuaToiXepMoiNhatTruoc() throws Exception {
        long khoaHai = themKhoa("word-co-ban", "PAID", "PUBLISHED", 500_000);
        String truoc = maDonMoi(hocSinh, khoaTraPhi);
        String sau = maDonMoi(hocSinh, khoaHai);

        mockMvc.perform(get("/api/orders").with(nguoiHoc(hocSinh)))
                .andExpect(jsonPath("$[*].code", contains(sau, truoc)));
    }

    @Test
    void daCoQuyenHocThiKhongTaoDon() throws Exception {
        jdbc.update("INSERT INTO enrollments (user_id, course_id, source) VALUES (?, ?, 'ORDER')",
                hocSinh, khoaTraPhi);
        taoDon(hocSinh, khoaTraPhi)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Bạn đã có quyền học khóa này"));
        assertThat(dem("orders")).isZero();
    }

    @Test
    void khoaMienPhiVaKhoaChuaCoHocPhiKhongMuaDuoc() throws Exception {
        long mienPhi = themKhoa("mien-phi", "FREE", "PUBLISHED", HOC_PHI);
        long chuaCoGia = themKhoa("chua-gia", "PAID", "PUBLISHED", 0);
        taoDon(hocSinh, mienPhi)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Khóa học miễn phí, bạn không cần mua"));
        taoDon(hocSinh, chuaCoGia)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Khóa học chưa mở bán"));
        assertThat(dem("orders")).isZero();
    }

    @Test
    void khoaNhapKhoaLuuTruVaKhoaKhongTonTaiTraCungMot404() throws Exception {
        long nhap = themKhoa("nhap", "PAID", "DRAFT", HOC_PHI);
        long luuTru = themKhoa("luu-tru", "PAID", "ARCHIVED", HOC_PHI);
        for (long id : List.of(nhap, luuTru, 999_999L)) {
            taoDon(hocSinh, id)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.detail").value("Không tìm thấy khóa học"));
        }
        assertThat(dem("orders")).isZero();
    }

    @Test
    void thieuMaKhoaHoacThieuMaGiaoDichThi400() throws Exception {
        mockMvc.perform(post("/api/orders").with(nguoiHoc(hocSinh)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(ma), "   ").andExpect(status().isBadRequest());
        xacNhan(idDon(ma), "X".repeat(101)).andExpect(status().isBadRequest());
        assertThat(trangThaiDon(ma)).isEqualTo("PENDING_PAYMENT");
    }

    @Test
    void chiAdminXemDanhSachVaXacNhanDon() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        mockMvc.perform(get("/api/admin/orders").with(nguoiHoc(hocSinh))).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/orders/" + idDon(ma) + "/confirm").with(nguoiHoc(hocSinh)).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"reference\":\"TU-XAC-NHAN\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/orders")).andExpect(status().isUnauthorized());
        assertThat(trangThaiDon(ma)).isEqualTo("PENDING_PAYMENT");
        assertThat(dem("enrollments")).isZero();
    }

    // T2: hệ thống chỉ phát hiện trả trùng khi là hai đơn khác nhau. Khoản chuyển dư cho cùng một đơn đã PAID không được
    // ghi lại ở đây; Admin xử lý ngoài hệ thống.
    @Test
    void khoanChuyenDuChoDonDaThanhToanBiTuChoiVaKhongDoiGi() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(ma), "FT1").andExpect(status().isOk());

        xacNhan(idDon(ma), "FT2")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Đơn hàng không ở trạng thái xác nhận được"));
        assertThat(trangThaiDon(ma)).isEqualTo("PAID");
        assertThat(dem("payments")).isEqualTo(1);
        assertThat(dem("payment_events")).isEqualTo(1);
        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
        mockMvc.perform(get("/api/admin/orders?needsRefund=true").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void tienVeSauKhiDonHetHanVanCapQuyen() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(ma);
        mockMvc.perform(get("/api/orders/" + ma).with(nguoiHoc(hocSinh)))
                .andExpect(jsonPath("$.status").value("EXPIRED"));

        xacNhan(idDon(ma), "FT-MUON").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAID"));
        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
    }

    @Test
    void donDaHoanTienKhongXacNhanLaiDuoc() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        jdbc.update("UPDATE orders SET status = 'REFUNDED', paid_at = created_at WHERE code = ?", ma);

        xacNhan(idDon(ma), "FT1").andExpect(status().isConflict());
        assertThat(dem("payments")).isZero();
        assertThat(dem("enrollments")).isZero();
    }

    @Test
    void motMaGiaoDichKhongXacNhanDuocHaiDon() throws Exception {
        String cuaAn = maDonMoi(hocSinh, khoaTraPhi);
        String cuaBinh = maDonMoi(nguoiKhac, khoaTraPhi);
        xacNhan(idDon(cuaAn), "FT-TRUNG").andExpect(status().isOk());

        // Khác hoa thường và thừa dấu cách vẫn là cùng một giao dịch.
        xacNhan(idDon(cuaBinh), "  ft-trung ")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Mã giao dịch này đã được ghi nhận"));
        assertThat(trangThaiDon(cuaBinh)).isEqualTo("PENDING_PAYMENT");
        assertThat(ketQuaDocBai(nguoiKhac)).isEqualTo(404);
        assertThat(dem("payments")).isEqualTo(1);
    }

    @Test
    void khongTimThayDonKhiAdminXacNhan() throws Exception {
        xacNhan(999_999, "FT1")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Không tìm thấy đơn hàng"));
    }

    @Test
    void traHaiLanChoCungKhoaThiLanSauVaoDanhSachCanHoan() throws Exception {
        String cu = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(cu);
        String moi = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(moi), "FT-MOI").andExpect(jsonPath("$.needsRefund").value(false));

        xacNhan(idDon(cu), "FT-CU")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"))
                .andExpect(jsonPath("$.needsRefund").value(true));

        assertThat(dem("enrollments")).isEqualTo(1);
        mockMvc.perform(get("/api/admin/orders?needsRefund=true").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].code").value(cu))
                .andExpect(jsonPath("$.items[0].needsRefund").value(true));
    }

    @Test
    void muaLaiSauKhiBiThuHoiKichHoatLaiDongCu() throws Exception {
        jdbc.update("""
                INSERT INTO enrollments (user_id, course_id, status, source, granted_by)
                VALUES (?, ?, 'REVOKED', 'ADMIN', ?)""", hocSinh, khoaTraPhi, admin);
        String ma = maDonMoi(hocSinh, khoaTraPhi);

        xacNhan(idDon(ma), "FT1").andExpect(status().isOk()).andExpect(jsonPath("$.needsRefund").value(false));

        assertThat(dem("enrollments")).isEqualTo(1);
        assertThat(jdbc.queryForMap("SELECT status, source, granted_by FROM enrollments"))
                .containsEntry("status", "ACTIVE").containsEntry("source", "ORDER").containsEntry("granted_by", null);
    }

    @Test
    void danhSachCuaAdminCoThongTinNguoiMuaVaLocDuoc() throws Exception {
        String cuaAn = maDonMoi(hocSinh, khoaTraPhi);
        String cuaBinh = maDonMoi(nguoiKhac, khoaTraPhi);
        xacNhan(idDon(cuaBinh), "FT1").andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/orders").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[*].code", contains(cuaBinh, cuaAn)))
                .andExpect(jsonPath("$.items[1].userEmail").value("an@example.com"))
                .andExpect(jsonPath("$.items[1].userDisplayName").value("Học sinh An"))
                .andExpect(jsonPath("$.items[1].courseTitle").value("Khóa excel-nang-cao"))
                .andExpect(jsonPath("$.items[1].amountVnd").value((int) HOC_PHI));
        mockMvc.perform(get("/api/admin/orders?status=PENDING_PAYMENT").with(quanTri()))
                .andExpect(jsonPath("$.items[*].code", contains(cuaAn)));
        mockMvc.perform(get("/api/admin/orders?q=" + cuaAn.toLowerCase()).with(quanTri()))
                .andExpect(jsonPath("$.items[*].code", contains(cuaAn)));
        mockMvc.perform(get("/api/admin/orders?q=binh@").with(quanTri()))
                .andExpect(jsonPath("$.items[*].code", contains(cuaBinh)));
        // % là chữ thường, không phải ký tự đại diện.
        mockMvc.perform(get("/api/admin/orders").param("q", "%").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(0));
        mockMvc.perform(get("/api/admin/orders?size=1&page=1").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[*].code", contains(cuaAn)));
        mockMvc.perform(get("/api/admin/orders?status=KHONG_CO").with(quanTri()))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/orders?size=51").with(quanTri()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void danhSachCuaAdminCungThayDonQuaHanLaExpired() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(ma);
        mockMvc.perform(get("/api/admin/orders?status=EXPIRED").with(quanTri()))
                .andExpect(jsonPath("$.items[*].code", contains(ma)));
    }

    @Test
    void khoaDaCoDonKhongXoaDuoc() throws Exception {
        long khoaKhongBai = themKhoa("khong-bai", "PAID", "PUBLISHED", HOC_PHI);
        maDonMoi(hocSinh, khoaKhongBai);

        mockMvc.perform(delete("/api/admin/courses/" + khoaKhongBai).with(quanTri()).with(csrf()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Không xóa được khóa học đã có đơn hàng"));
    }

    // Database là chốt cuối cho các ràng buộc, kể cả khi mã ứng dụng sai.
    @Test
    void databaseChanDonSaiVaThanhToanSai() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        long donId = idDon(ma);
        String themDon = """
                INSERT INTO orders (code, user_id, course_id, amount_vnd, status, expires_at, created_at)
                VALUES (?, ?, ?, ?, ?, NOW(6), NOW(6))""";

        // Mỗi người một đơn đang chờ cho mỗi khóa.
        assertThat(biChan(themDon, "SXTRUNG222", hocSinh, khoaTraPhi, 1, "PENDING_PAYMENT")).isTrue();
        assertThat(biChan(themDon, "SXCUDAHET2", hocSinh, khoaTraPhi, 1, "EXPIRED")).isFalse();
        assertThat(biChan(themDon, "SXGIAKHONG", nguoiKhac, khoaTraPhi, 0, "EXPIRED")).isTrue();
        assertThat(biChan(themDon, "SXTHIEUNGA", nguoiKhac, khoaTraPhi, 1, "PAID")).isTrue();
        assertThat(biChan(themDon, ma, nguoiKhac, khoaTraPhi, 1, "EXPIRED")).isTrue();

        String themTien = """
                INSERT INTO payments (order_id, method, amount_vnd, reference, confirmed_by, paid_at)
                VALUES (?, ?, ?, ?, ?, NOW(6))""";
        assertThat(biChan(themTien, donId, "VIETQR", 1, "A", null)).isTrue();
        assertThat(biChan(themTien, donId, "VIETQR", 0, "B", admin)).isTrue();
        assertThat(biChan(themTien, donId, "VNPAY", 1, "C", null)).isFalse();
        assertThat(biChan(themTien, donId, "VNPAY", 1, "C", null)).isTrue();
        assertThat(biChan("INSERT INTO payment_events (order_id, source, result) VALUES (?, 'ADMIN', 'X')", donId))
                .isTrue();
    }

    private boolean biChan(String sql, Object... thamSo) {
        try {
            jdbc.update(sql, thamSo);
            return false;
        } catch (org.springframework.dao.DataAccessException e) {
            return true;
        }
    }

    @Test
    void nhieuYeuCauMuaCungLucChiTaoMotDon() throws Exception {
        List<Integer> ketQua = chayCungLuc(6, i -> () -> taoDon(hocSinh, khoaTraPhi)
                .andReturn().getResponse().getStatus());

        assertThat(ketQua).allMatch(s -> s == 200 || s == 201).containsOnlyOnce(201);
        assertThat(dem("orders")).isEqualTo(1);
    }

    @Test
    void xacNhanCungMotDonCungLucChiThanhCongMotLan() throws Exception {
        long donId = idDon(maDonMoi(hocSinh, khoaTraPhi));

        List<Integer> ketQua = chayCungLuc(4, i -> () -> xacNhan(donId, "FT-SONG-SONG-" + i)
                .andReturn().getResponse().getStatus());

        assertThat(ketQua).containsExactlyInAnyOrder(200, 409, 409, 409);
        assertThat(dem("payments")).isEqualTo(1);
        assertThat(dem("enrollments")).isEqualTo(1);
    }

    @Test
    void haiDonCuaMotNguoiXacNhanCungLucThiDungMotLanPhaiHoan() throws Exception {
        String cu = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(cu);
        List<Long> haiDon = List.of(idDon(cu), idDon(maDonMoi(hocSinh, khoaTraPhi)));

        List<Integer> ketQua = chayCungLuc(2, i -> () -> xacNhan(haiDon.get(i), "FT-HAI-DON-" + i)
                .andReturn().getResponse().getStatus());

        assertThat(ketQua).containsExactly(200, 200);
        assertThat(jdbc.queryForList("SELECT needs_refund FROM payments", Boolean.class))
                .containsExactlyInAnyOrder(true, false);
        assertThat(dem("enrollments")).isEqualTo(1);
    }

    // Mọi luồng chờ ở cùng một vạch rồi mới chạy, để các yêu cầu thực sự chồng nhau.
    private static List<Integer> chayCungLuc(int soLuong, IntFunction<Callable<Integer>> viec) throws Exception {
        ExecutorService luong = Executors.newFixedThreadPool(soLuong);
        try {
            CountDownLatch vach = new CountDownLatch(1);
            List<Future<Integer>> dangCho = new ArrayList<>();
            for (int i = 0; i < soLuong; i++) {
                Callable<Integer> motViec = viec.apply(i);
                dangCho.add(luong.submit(() -> {
                    vach.await();
                    return motViec.call();
                }));
            }
            vach.countDown();
            List<Integer> ketQua = new ArrayList<>();
            for (Future<Integer> f : dangCho) {
                ketQua.add(f.get());
            }
            return ketQua;
        } finally {
            luong.shutdownNow();
        }
    }

    @Test
    void hoanTienThuHoiQuyenNhungGiuTienDoVaChoMuaLai() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(ma), "FT1").andExpect(status().isOk());
        jdbc.update("INSERT INTO lesson_progress (user_id, lesson_id, status) SELECT ?, id, 'COMPLETED' FROM lessons",
                hocSinh);

        hoanTien(idDon(ma), "HT1")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUNDED"))
                .andExpect(jsonPath("$.needsRefund").value(false));

        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(404);
        assertThat(trangThaiGhiDanh()).isEqualTo("REVOKED");
        assertThat(dem("lesson_progress")).isEqualTo(1);
        assertThat(jdbc.queryForMap(
                "SELECT order_id, source, reference, amount_vnd, actor_id FROM payment_events WHERE result = 'REFUNDED'"))
                .containsEntry("order_id", idDon(ma)).containsEntry("source", "ADMIN")
                .containsEntry("reference", "HT1").containsEntry("amount_vnd", HOC_PHI)
                .containsEntry("actor_id", admin);
        mockMvc.perform(get("/api/orders/" + ma).with(nguoiHoc(hocSinh)))
                .andExpect(jsonPath("$.status").value("REFUNDED"));
        taoDon(hocSinh, khoaTraPhi).andExpect(status().isCreated());
    }

    @Test
    void chiHoanDuocDonDaThanhToanVaChiMotLan() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        hoanTien(idDon(ma), "HT0").andExpect(status().isConflict());
        xacNhan(idDon(ma), "FT1").andExpect(status().isOk());
        hoanTien(idDon(ma), "HT1").andExpect(status().isOk());

        hoanTien(idDon(ma), "HT2").andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Chỉ hoàn tiền được đơn đã thanh toán"));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM payment_events WHERE result = 'REFUNDED'", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void conDonKhacDaTraThiHoanMotDonKhongMatQuyen() throws Exception {
        String cu = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(cu);
        String moi = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(moi), "FT-MOI");
        xacNhan(idDon(cu), "FT-CU").andExpect(jsonPath("$.needsRefund").value(true));

        hoanTien(idDon(cu), "HT1").andExpect(status().isOk()).andExpect(jsonPath("$.needsRefund").value(false));

        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
        mockMvc.perform(get("/api/admin/orders?needsRefund=true").with(quanTri()))
                .andExpect(jsonPath("$.totalItems").value(0));

        hoanTien(idDon(moi), "HT2").andExpect(status().isOk());

        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(404);
    }

    // Trả đơn mới trước rồi mới trả đơn cũ đã hết hạn: đơn "mới" là đơn gốc, đơn "cũ" là khoản thừa cần hoàn.
    // Trả về {mã đơn gốc, mã đơn thừa}.
    private String[] traHaiLan(long nguoiHoc, String hauTo) throws Exception {
        String thua = maDonMoi(nguoiHoc, khoaTraPhi);
        choQuaHan(thua);
        String goc = maDonMoi(nguoiHoc, khoaTraPhi);
        xacNhan(idDon(goc), "FT-GOC-" + hauTo).andExpect(status().isOk());
        xacNhan(idDon(thua), "FT-THUA-" + hauTo).andExpect(jsonPath("$.needsRefund").value(true));
        return new String[] {goc, thua};
    }

    private ResultActions danhSachCanHoan() throws Exception {
        return mockMvc.perform(get("/api/admin/orders?needsRefund=true").with(quanTri()));
    }

    // L1: hai đơn cùng khóa đều đã trả thì chỉ có MỘT khoản phải trả lại. Hoàn đơn gốc là đã trả khoản đó; đơn còn lại
    // thành tiền của quyền học đang giữ, không được tiếp tục báo "cần hoàn" để Admin hoàn lần nữa.
    @Test
    void hoanDonGocThiDonThuaKhongConNamTrongDanhSachCanHoan() throws Exception {
        String[] don = traHaiLan(hocSinh, "A");

        hoanTien(idDon(don[0]), "HT1").andExpect(status().isOk());

        danhSachCanHoan().andExpect(jsonPath("$.totalItems").value(0));
        mockMvc.perform(get("/api/admin/orders?q=" + don[1]).with(quanTri()))
                .andExpect(jsonPath("$.items[0].status").value("PAID"))
                .andExpect(jsonPath("$.items[0].needsRefund").value(false));
        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
    }

    @Test
    void baDonDaTraThiHoanDonGocChiBotDungMotKhoanCanHoan() throws Exception {
        String mot = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(mot);
        String hai = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(hai);
        String goc = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(goc), "FT-GOC");
        xacNhan(idDon(mot), "FT-MOT");
        xacNhan(idDon(hai), "FT-HAI");
        danhSachCanHoan().andExpect(jsonPath("$.totalItems").value(2));

        hoanTien(idDon(goc), "HT1").andExpect(status().isOk());

        danhSachCanHoan().andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void hoanTienCuaNguoiNayKhongDungKhoanCanHoanCuaNguoiKhac() throws Exception {
        String[] cuaAn = traHaiLan(hocSinh, "AN");
        String[] cuaBinh = traHaiLan(nguoiKhac, "BINH");

        hoanTien(idDon(cuaAn[0]), "HT1").andExpect(status().isOk());

        danhSachCanHoan()
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].code").value(cuaBinh[1]));
    }

    // Quyền do Admin cấp: tiền của mọi đơn đều thừa, hoàn một đơn không làm đơn kia hết phải hoàn.
    @Test
    void quyenDoAdminCapThiDonConLaiVanCanHoan() throws Exception {
        String truoc = maDonMoi(hocSinh, khoaTraPhi);
        choQuaHan(truoc);
        String sau = maDonMoi(hocSinh, khoaTraPhi);
        jdbc.update("""
                INSERT INTO enrollments (user_id, course_id, status, source, granted_by)
                VALUES (?, ?, 'ACTIVE', 'ADMIN', ?)""", hocSinh, khoaTraPhi, admin);
        xacNhan(idDon(sau), "FT1").andExpect(jsonPath("$.needsRefund").value(true));
        xacNhan(idDon(truoc), "FT2").andExpect(jsonPath("$.needsRefund").value(true));

        hoanTien(idDon(sau), "HT1").andExpect(status().isOk());

        danhSachCanHoan()
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].code").value(truoc));
        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
    }

    @Test
    void hoanCungMotDonCungLucChiThanhCongMotLan() throws Exception {
        long donId = idDon(maDonMoi(hocSinh, khoaTraPhi));
        xacNhan(donId, "FT1").andExpect(status().isOk());

        List<Integer> ketQua = chayCungLuc(4, i -> () -> hoanTien(donId, "HT-SONG-SONG-" + i)
                .andReturn().getResponse().getStatus());

        assertThat(ketQua).containsExactlyInAnyOrder(200, 409, 409, 409);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM payment_events WHERE result = 'REFUNDED'", Integer.class))
                .isEqualTo(1);
    }

    @Test
    void hoanDonTraThuaKhongThuHoiQuyenDoAdminCap() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        jdbc.update("""
                INSERT INTO enrollments (user_id, course_id, status, source, granted_by)
                VALUES (?, ?, 'ACTIVE', 'ADMIN', ?)""", hocSinh, khoaTraPhi, admin);
        xacNhan(idDon(ma), "FT1").andExpect(jsonPath("$.needsRefund").value(true));

        hoanTien(idDon(ma), "HT1").andExpect(status().isOk());

        assertThat(trangThaiGhiDanh()).isEqualTo("ACTIVE");
        assertThat(ketQuaDocBai(hocSinh)).isEqualTo(200);
    }

    @Test
    void hoanTienChiAdminCanCsrfVaMaGiaoDich() throws Exception {
        String ma = maDonMoi(hocSinh, khoaTraPhi);
        xacNhan(idDon(ma), "FT1");
        String duongDan = "/api/admin/orders/" + idDon(ma) + "/refund";
        String than = "{\"reference\":\"HT1\"}";

        mockMvc.perform(post(duongDan).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(than))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post(duongDan).with(nguoiHoc(hocSinh)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(than)).andExpect(status().isForbidden());
        mockMvc.perform(post(duongDan).with(quanTri()).contentType(MediaType.APPLICATION_JSON).content(than))
                .andExpect(status().isForbidden());
        hoanTien(idDon(ma), "  ").andExpect(status().isBadRequest());
        hoanTien(999_999, "HT1").andExpect(status().isNotFound());

        assertThat(trangThaiDon(ma)).isEqualTo("PAID");
    }
}
