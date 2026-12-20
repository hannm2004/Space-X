package vn.spacex.ai;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

// Máy chủ Gemini giả (MockRestServiceServer): không gọi dịch vụ thật.
class GeminiChatModelTest {

    private static final String URL = "https://ai.test/v1beta/models/mo-hinh:generateContent";

    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
    private final GeminiChatModel model = new GeminiChatModel(builder, "https://ai.test", "khoa-bi-mat", "mo-hinh");

    private static ModelRequest cauHoi(ModelMessage... tinNhan) {
        return new ModelRequest("Chỉ dẫn hệ thống",
                tinNhan.length == 0 ? List.of(new ModelMessage.UserText("Chào")) : List.of(tinNhan),
                List.of(new ToolSpec("tim", "Tìm khóa", Map.of("type", "object"))));
    }

    private void traVe(String json) {
        server.expect(requestTo(URL)).andRespond(withSuccess(json, MediaType.APPLICATION_JSON));
    }

    @Test
    void guiKhoaOHeaderVaDungDangYeuCau() {
        server.expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "khoa-bi-mat"))
                .andExpect(jsonPath("$.systemInstruction.parts[0].text").value("Chỉ dẫn hệ thống"))
                .andExpect(jsonPath("$.contents[0].role").value("user"))
                .andExpect(jsonPath("$.contents[0].parts[0].text").value("Chào"))
                .andExpect(jsonPath("$.tools[0].functionDeclarations[0].name").value("tim"))
                .andExpect(jsonPath("$.tools[0].functionDeclarations[0].description").value("Tìm khóa"))
                .andExpect(jsonPath("$.tools[0].functionDeclarations[0].parameters.type").value("object"))
                .andExpect(jsonPath("$.generationConfig.maxOutputTokens").isNumber())
                .andRespond(withSuccess("""
                        {"candidates":[{"content":{"role":"model","parts":[
                          {"text":"suy nghĩ nội bộ","thought":true},{"text":"Xin "},{"text":"chào"}]}}]}""",
                        MediaType.APPLICATION_JSON));

        ModelReply reply = model.reply(cauHoi());

        assertThat(reply.text()).isEqualTo("Xin chào");
        assertThat(reply.toolCalls()).isEmpty();
        server.verify();
    }

    @Test
    void docLoiGoiCongCu() {
        traVe("""
                {"candidates":[{"content":{"role":"model","parts":[
                  {"functionCall":{"id":"c1","name":"tim","args":{"keyword":"excel","limit":2}},
                   "thoughtSignature":"abc"}]}}]}""");

        ModelReply reply = model.reply(cauHoi());

        assertThat(reply.toolCalls()).containsExactly(
                new ToolCall("c1", "tim", Map.of("keyword", "excel", "limit", 2)));
        assertThat(reply.providerContent()).isNotNull();
    }

    // Lượt của mô hình phải gửi trả nguyên vẹn (kể cả thoughtSignature), rồi mới tới kết quả công cụ.
    @Test
    void guiTraNguyenLuotCuaMoHinhVaKetQuaCongCu() {
        traVe("""
                {"candidates":[{"content":{"role":"model","parts":[
                  {"functionCall":{"name":"tim","args":{}},"thoughtSignature":"chu-ky"}]}}]}""");
        ModelReply dau = model.reply(cauHoi());
        server.reset();
        server.expect(requestTo(URL))
                .andExpect(jsonPath("$.contents[1].role").value("model"))
                .andExpect(jsonPath("$.contents[1].parts[0].thoughtSignature").value("chu-ky"))
                .andExpect(jsonPath("$.contents[2].role").value("user"))
                .andExpect(jsonPath("$.contents[2].parts[0].functionResponse.name").value("tim"))
                .andExpect(jsonPath("$.contents[2].parts[0].functionResponse.response.so").value(3))
                .andExpect(jsonPath("$.contents[2].parts[0].functionResponse.id").doesNotExist())
                .andRespond(withSuccess("{\"candidates\":[]}", MediaType.APPLICATION_JSON));

        ModelReply sau = model.reply(cauHoi(new ModelMessage.UserText("Chào"),
                new ModelMessage.ModelToolCalls(dau.providerContent()),
                new ModelMessage.ToolResults(List.of(new ToolResult(null, "tim", Map.of("so", 3))))));

        // Không có ứng viên nào (ví dụ bị bộ lọc chặn): trả chữ rỗng.
        assertThat(sau.text()).isEmpty();
        assertThat(sau.toolCalls()).isEmpty();
        server.verify();
    }

    @Test
    void loiTuNhaCungCapThanhAiUnavailable() {
        for (HttpStatus loi : List.of(HttpStatus.BAD_REQUEST, HttpStatus.TOO_MANY_REQUESTS,
                HttpStatus.INTERNAL_SERVER_ERROR)) {
            server.reset();
            server.expect(requestTo(URL)).andRespond(withStatus(loi).body("{\"error\":\"chi tiet noi bo\"}"));

            assertThatThrownBy(() -> model.reply(cauHoi()))
                    .isInstanceOf(AiUnavailableException.class)
                    .hasMessageNotContaining("chi tiet noi bo")
                    .hasMessageNotContaining("khoa-bi-mat");
        }
    }

    // Trên Render bị 404 mà log chỉ ghi mã nên không biết model nào sai (Tuần 10): log phải nêu tên model, vẫn không lộ
    // khóa hay thân phản hồi.
    @Test
    void logGhiTenModelKhiGeminiTraLoiHoacQuaThoiGianCho() {
        ch.qos.logback.classic.Logger logger =
                (ch.qos.logback.classic.Logger) org.slf4j.LoggerFactory.getLogger(GeminiChatModel.class);
        ch.qos.logback.core.read.ListAppender<ch.qos.logback.classic.spi.ILoggingEvent> logs =
                new ch.qos.logback.core.read.ListAppender<>();
        logs.start();
        logger.addAppender(logs);
        try {
            server.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.NOT_FOUND).body("{\"error\":\"chi tiet noi bo\"}"));
            assertThatThrownBy(() -> model.reply(cauHoi())).isInstanceOf(AiUnavailableException.class);
            server.reset();
            server.expect(requestTo(URL)).andRespond(withException(new HttpTimeoutException("request timed out")));
            assertThatThrownBy(() -> model.reply(cauHoi())).isInstanceOf(AiTimeoutException.class);

            List<String> dong = logs.list.stream().map(ch.qos.logback.classic.spi.ILoggingEvent::getFormattedMessage)
                    .toList();
            assertThat(dong).anyMatch(d -> d.contains("404") && d.contains("mo-hinh"));
            assertThat(dong).anyMatch(d -> d.contains("thời gian chờ") && d.contains("mo-hinh"));
            assertThat(dong).noneMatch(d -> d.contains("khoa-bi-mat") || d.contains("chi tiet noi bo"));
        } finally {
            logger.detachAppender(logs);
        }
    }

    @Test
    void phanHoiKhongDocDuocThanhAiUnavailable() {
        server.expect(requestTo(URL)).andRespond(withSuccess("khong phai json", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> model.reply(cauHoi())).isInstanceOf(AiUnavailableException.class);
    }

    @Test
    void quaThoiGianChoThanhAiTimeout() {
        server.expect(requestTo(URL)).andRespond(withException(new SocketTimeoutException("doc qua lau")));
        assertThatThrownBy(() -> model.reply(cauHoi())).isInstanceOf(AiTimeoutException.class);

        server.reset();
        server.expect(requestTo(URL)).andRespond(withException(new HttpTimeoutException("request timed out")));
        assertThatThrownBy(() -> model.reply(cauHoi())).isInstanceOf(AiTimeoutException.class);
    }

    @Test
    void chuaCauHinhKhoaHoacModelThiKhongGoiRaNgoai() {
        for (GeminiChatModel thieu : List.of(new GeminiChatModel(builder, "https://ai.test", "", "mo-hinh"),
                new GeminiChatModel(builder, "https://ai.test", "khoa", " "))) {
            assertThatThrownBy(() -> thieu.reply(cauHoi())).isInstanceOf(AiUnavailableException.class);
        }
        // Không đặt kỳ vọng nào: có yêu cầu gửi đi thì verify báo lỗi.
        server.verify();
    }

    @Test
    void coModelDuPhongThiGoiDungModelDoVaKhongDuPhongTiep() {
        ChatModel duPhong = new GeminiChatModel(builder, "https://ai.test", "khoa-bi-mat", "mo-hinh", "du-phong")
                .fallback().orElseThrow();
        server.expect(requestTo("https://ai.test/v1beta/models/du-phong:generateContent"))
                .andExpect(header("x-goog-api-key", "khoa-bi-mat"))
                .andRespond(withSuccess("""
                        {"candidates":[{"content":{"role":"model","parts":[{"text":"ok"}]}}]}""",
                        MediaType.APPLICATION_JSON));

        assertThat(duPhong.reply(cauHoi()).text()).isEqualTo("ok");
        assertThat(duPhong.fallback()).isEmpty();
        server.verify();
    }

    @Test
    void khongDatHoacTrungModelChinhThiKhongCoDuPhong() {
        assertThat(model.fallback()).isEmpty();
        assertThat(new GeminiChatModel(builder, "https://ai.test", "k", "mo-hinh", " mo-hinh ").fallback()).isEmpty();
        assertThat(new GeminiChatModel(builder, "https://ai.test", "k", "mo-hinh", "  ").fallback()).isEmpty();
    }

    // Khi mô hình chính quá tải (503/429) mà không có mô hình dự phòng thì chat hỏng hàng loạt (N2): phải báo ngay lúc khởi động.
    @Test
    void canhBaoKhiCoKhoaVaModelChinhNhungKhongCoModelDuPhong() {
        assertThat(GeminiChatModel.startupWarning("khoa", "mo-hinh", "")).isPresent();
        assertThat(GeminiChatModel.startupWarning("khoa", "mo-hinh", "  ")).isPresent();
        assertThat(GeminiChatModel.startupWarning("khoa", "mo-hinh", " mo-hinh ")).isPresent();
    }

    @Test
    void khongCanhBaoKhiDuPhongHopLeHoacChuaBatAi() {
        assertThat(GeminiChatModel.startupWarning("khoa", "mo-hinh", "du-phong")).isEmpty();
        assertThat(GeminiChatModel.startupWarning("", "mo-hinh", "")).isEmpty();
        assertThat(GeminiChatModel.startupWarning("khoa", " ", "")).isEmpty();
    }

    @Test
    void loiCanhBaoNeuTenBienMoiTruongVaKhongLoKhoa() {
        String loi = GeminiChatModel.startupWarning("khoa-bi-mat", "mo-hinh", "").orElseThrow();

        assertThat(loi).contains("GEMINI_FALLBACK_MODEL").doesNotContain("khoa-bi-mat");
    }

    // Trên Render thiếu biến thì chatbot trả 502 mà log im lặng (Tuần 9): lúc gọi phải ghi rõ biến nào đang thiếu.
    @Test
    void nenGhiRoBienNaoDangThieu() {
        assertThat(GeminiChatModel.missingConfig("khoa", "mo-hinh")).isEmpty();
        assertThat(GeminiChatModel.missingConfig(" ", "mo-hinh").orElseThrow()).contains("GEMINI_API_KEY")
                .doesNotContain("GEMINI_MODEL");
        assertThat(GeminiChatModel.missingConfig("khoa", "").orElseThrow()).contains("GEMINI_MODEL")
                .doesNotContain("GEMINI_API_KEY");
        assertThat(GeminiChatModel.missingConfig("", " ").orElseThrow()).contains("GEMINI_API_KEY", "GEMINI_MODEL");
    }

    // Đọc tệp cấu hình thô, không qua biến môi trường của máy chạy test: kiểm tra giá trị mặc định khi biến không được đặt.
    @Test
    void macDinhModelDuPhongLaFlashLiteKhiKhongDatBienMoiTruong() throws Exception {
        java.util.Properties props = new java.util.Properties();
        try (var in = getClass().getResourceAsStream("/application.properties")) {
            props.load(new java.io.InputStreamReader(in, java.nio.charset.StandardCharsets.UTF_8));
        }

        assertThat(props.getProperty("app.ai.gemini.fallback-model"))
                .isEqualTo("${GEMINI_FALLBACK_MODEL:gemini-3.5-flash-lite}");
    }
}
