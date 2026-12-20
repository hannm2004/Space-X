package vn.spacex.ai;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.SocketTimeoutException;
import java.net.http.HttpClient;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.TimeoutException;

// Gọi API generateContent của Gemini bằng RestClient có sẵn, không thêm thư viện. Khóa đi trong header, không nằm trên
// đường dẫn. Log chỉ ghi mã trạng thái: thân yêu cầu và phản hồi có câu hỏi của người dùng.
@Component
public class GeminiChatModel implements ChatModel {

    private static final Logger log = LoggerFactory.getLogger(GeminiChatModel.class);
    private static final int MAX_OUTPUT_TOKENS = 4096;
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);

    private final RestClient client;
    private final String apiKey;
    private final String model;
    // Rỗng khi không có mô hình dự phòng.
    private final String fallbackModel;

    @Autowired
    public GeminiChatModel(@Value("${app.ai.gemini.base-url}") String baseUrl,
                           @Value("${app.ai.gemini.api-key}") String apiKey,
                           @Value("${app.ai.gemini.model}") String model,
                           @Value("${app.ai.gemini.fallback-model}") String fallbackModel,
                           @Value("${app.ai.timeout}") Duration timeout) {
        this(RestClient.builder().requestFactory(requestFactory(timeout)), baseUrl, apiKey, model, fallbackModel);
        startupWarning(apiKey, model, fallbackModel).ifPresent(log::warn);
    }

    // Mô hình chính hay trả 503/429 lúc tải cao; không có mô hình dự phòng thì chat hỏng cả loạt (N2). Chỉ cảnh báo khi AI
    // đã được bật (có khóa và tên mô hình chính). Không đưa khóa vào thông điệp.
    static Optional<String> startupWarning(String apiKey, String model, String fallbackModel) {
        if (apiKey.isBlank() || model.isBlank()) {
            return Optional.empty();
        }
        String duPhong = fallbackModel.strip();
        if (!duPhong.isEmpty() && !duPhong.equals(model.strip())) {
            return Optional.empty();
        }
        return Optional.of("Chưa có mô hình Gemini dự phòng (GEMINI_FALLBACK_MODEL trống hoặc trùng GEMINI_MODEL): "
                + "khi mô hình chính quá tải thì chatbot sẽ báo lỗi. Hãy đặt GEMINI_FALLBACK_MODEL.");
    }

    // Tên biến đang thiếu, không có giá trị biến. Thiếu biến thì mọi câu hỏi trả 502; không ghi log thì người xem log
    // Render không biết vì sao.
    static Optional<String> missingConfig(String apiKey, String model) {
        List<String> missing = new ArrayList<>();
        if (apiKey.isBlank()) {
            missing.add("GEMINI_API_KEY");
        }
        if (model.isBlank()) {
            missing.add("GEMINI_MODEL");
        }
        if (missing.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of("Chatbot không gọi được Gemini vì chưa đặt " + String.join(" và ", missing));
    }

    GeminiChatModel(RestClient.Builder builder, String baseUrl, String apiKey, String model) {
        this(builder, baseUrl, apiKey, model, "");
    }

    GeminiChatModel(RestClient.Builder builder, String baseUrl, String apiKey, String model, String fallbackModel) {
        this(builder.baseUrl(baseUrl).build(), apiKey.strip(), model.strip(), fallbackModel.strip());
    }

    private GeminiChatModel(RestClient client, String apiKey, String model, String fallbackModel) {
        this.client = client;
        this.apiKey = apiKey;
        this.model = model;
        this.fallbackModel = fallbackModel;
    }

    @Override
    public Optional<ChatModel> fallback() {
        if (fallbackModel.isEmpty() || fallbackModel.equals(model)) {
            return Optional.empty();
        }
        return Optional.of(new GeminiChatModel(client, apiKey, fallbackModel, ""));
    }

    private static JdkClientHttpRequestFactory requestFactory(Duration timeout) {
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(CONNECT_TIMEOUT).build());
        factory.setReadTimeout(timeout);
        return factory;
    }

    @Override
    public ModelReply reply(ModelRequest request) {
        Optional<String> missing = missingConfig(apiKey, model);
        if (missing.isPresent()) {
            log.warn(missing.get());
            throw new AiUnavailableException(missing.get());
        }
        try {
            Map<String, Object> response = client.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body(request))
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
            return parse(response);
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            log.warn("Gemini trả mã {} (model {})", status, model);
            throw new AiUnavailableException("Gemini trả mã " + status);
        } catch (RestClientException e) {
            if (isTimeout(e)) {
                log.warn("Gemini quá thời gian chờ (model {})", model);
                throw new AiTimeoutException();
            }
            log.warn("Không gọi được Gemini (model {}): {}", model, e.getClass().getSimpleName());
            throw new AiUnavailableException("Không gọi được Gemini");
        }
    }

    private static boolean isTimeout(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof SocketTimeoutException || cause instanceof HttpTimeoutException
                    || cause instanceof TimeoutException) {
                return true;
            }
        }
        return false;
    }

    private static Map<String, Object> body(ModelRequest request) {
        List<Map<String, Object>> declarations = request.tools().stream()
                .map(tool -> Map.<String, Object>of("name", tool.name(), "description", tool.description(),
                        "parameters", tool.parameters()))
                .toList();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", request.systemInstruction()))));
        body.put("contents", request.messages().stream().map(GeminiChatModel::content).toList());
        body.put("tools", List.of(Map.of("functionDeclarations", declarations)));
        body.put("generationConfig", Map.of("temperature", 0.2, "maxOutputTokens", MAX_OUTPUT_TOKENS));
        return body;
    }

    private static Object content(ModelMessage message) {
        return switch (message) {
            case ModelMessage.UserText user -> Map.of("role", "user", "parts", List.of(Map.of("text", user.text())));
            case ModelMessage.ModelToolCalls calls -> calls.providerContent();
            case ModelMessage.ToolResults results -> Map.of("role", "user", "parts",
                    results.results().stream().map(GeminiChatModel::functionResponse).toList());
        };
    }

    private static Map<String, Object> functionResponse(ToolResult result) {
        Map<String, Object> response = new LinkedHashMap<>();
        if (result.id() != null) {
            response.put("id", result.id());
        }
        response.put("name", result.name());
        response.put("response", result.response());
        return Map.of("functionResponse", response);
    }

    // Không có ứng viên (bị bộ lọc chặn, hết token...) thì trả chữ rỗng: Agent coi như không tìm thấy.
    private static ModelReply parse(Map<String, Object> response) {
        if (response == null
                || !(response.get("candidates") instanceof List<?> candidates)
                || candidates.isEmpty()
                || !(candidates.getFirst() instanceof Map<?, ?> candidate)
                || !(candidate.get("content") instanceof Map<?, ?> content)
                || !(content.get("parts") instanceof List<?> parts)) {
            return new ModelReply("", List.of(), null);
        }
        StringBuilder text = new StringBuilder();
        List<ToolCall> calls = new ArrayList<>();
        for (Object item : parts) {
            if (!(item instanceof Map<?, ?> part)) {
                continue;
            }
            if (part.get("functionCall") instanceof Map<?, ?> call && call.get("name") instanceof String name) {
                String id = call.get("id") instanceof String value ? value : null;
                calls.add(new ToolCall(id, name, arguments(call.get("args"))));
            } else if (part.get("text") instanceof String value && !Boolean.TRUE.equals(part.get("thought"))) {
                text.append(value);
            }
        }
        return new ModelReply(text.toString(), calls, content);
    }

    private static Map<String, Object> arguments(Object value) {
        Map<String, Object> arguments = new LinkedHashMap<>();
        if (value instanceof Map<?, ?> map) {
            map.forEach((key, argument) -> arguments.put(String.valueOf(key), argument));
        }
        return arguments;
    }
}
