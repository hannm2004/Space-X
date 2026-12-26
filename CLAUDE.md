# CLAUDE.md — Quy tắc làm việc cho dự án Space-X

Đồ án chuyên ngành của một sinh viên CNTT, làm một mình trong 11 tuần. Mức độ: đồ án sinh viên làm chuyên nghiệp (có test, CI, phân quyền, tài liệu), không phải hệ thống doanh nghiệp.
Nhật ký phát triển: `docs/NHAT-KY-PHAT-TRIEN.md`. Kế hoạch `docs/PLAN.md`, phạm vi và use case `docs/PROJECT_SCOPE.md`, nhật ký quyết định `docs/DECISIONS.md`, đặc tả chuyển hướng `docs/SPACE-X-2.0.md` (D40 thay một phần), bản gốc D40 `docs/D40-tu-hoc-truc-tuyen.md` **chỉ có ở máy** (không push). Khi có mâu thuẫn, `docs/DECISIONS.md` là nguồn sự thật.

## Dự án là gì
Space-X là website của **Trung tâm Tin học SPACE-X** (trung tâm hư cấu; đồ án sinh viên, môi trường thử nghiệm, không thu tiền thật), nội dung **tiếng Việt**: nền tảng **tự học trực tuyến** có khóa miễn phí và khóa trả phí. csc.edu.vn chỉ là mẫu tham khảo cho cách tổ chức danh mục và bố cục trang khóa, **không chép nội dung** (xem "Ràng buộc nghiệp vụ").
Nội dung chia: nhóm chương trình (một cấp, 9 lĩnh vực) → khóa học → module (tùy chọn) → bài. Loại khóa là `courses.access_type` (`FREE` hoặc `PAID`), đặt tường minh, **không suy ra từ giá 0**. Bài chưa gắn module thì hiển thị phẳng. Các khóa chứa 31 bài Tin học cũ chuyển thành `FREE`, gom vào nhóm "Tin học phổ thông". Làm kỹ 4–6 khóa có nội dung thật. Mô tả khóa và bài học do người dùng tự viết, không sao chép sách giáo khoa hay website khác.
Vai trò: Khách (chưa đăng nhập), Học viên `LEARNER`, Quản trị `ADMIN`. Không có `TEACHER`.
Phạm vi đích (phần đã có xem bảng tính năng trong `README.md`): danh mục và danh sách khóa có bộ lọc, trang khóa (đề cương và giá công khai), "Học miễn phí", mua khóa (phải đăng nhập; khách đăng ký nhanh bằng Google), thanh toán thử nghiệm (VietQR, VNPay sandbox), email, "Khóa học của tôi", tài khoản (email + Google), trang quản trị (dashboard, nhóm, khóa, module, bài, ảnh, đơn, ghi danh, người dùng), chatbot (RAG trả lời kèm trích dẫn và AI Agent chỉ đọc, dùng chung một khung chat).
**Đã bỏ hẳn (D40):** lịch khai giảng, lớp, giữ chỗ, chương trình đào tạo, mega menu phức tạp, MoMo, ZaloPay, chứng nhận, mã giảm giá.
**Thêm theo D42:** giỏ hàng ở trình duyệt (mỗi khóa một đơn), tin tức là bài cố định trong mã (không có blog quản trị), trang hướng dẫn thanh toán và liên hệ (chỉ thông tin hư cấu, không có form), menu đầu trang xổ danh mục.
**9 lĩnh vực (D42):** Tin học văn phòng; Lập trình; Thiết kế web; Đồ họa đa phương tiện; Phân tích dữ liệu; Trí tuệ nhân tạo ứng dụng; Mạng máy tính và hệ thống; Kiểm thử phần mềm; Tin học phổ thông.
Thứ tự làm (D40 mục 4, **đã chốt theo D45**; thầy góp ý khác thì báo sau): sửa an toàn và đúng tiền trước, rồi deploy, rồi dữ liệu và nội dung, cuối cùng tới tính năng hoãn (email, module, hết hạn đơn định kỳ, VNPay nếu chưa có mã sandbox); Tuần 11 chỉ kiểm thử, rà bảo mật và viết báo cáo. **Không bao giờ cắt:** quy tắc quyền, RAG có trích dẫn.
**Không làm ở bản nộp này (D45, đã ghi vào Hạn chế ở `README.md`):** thanh toán tại quầy, ưu đãi học phí, tra cứu điểm. Muốn làm thì phải hỏi người dùng, không tự thêm.
Space-X là tên dự án, không liên quan SpaceX/vũ trụ. Quyết định chuyển hướng: D38, được D40 thay một phần (`docs/DECISIONS.md`).

## Cách làm việc với AI
Người dùng phải hiểu và tự giải thích được mọi phần của dự án trước giảng viên.
- **Phân vai (đúng thực tế từ khoảng 2026-11-08):** AI (Claude) hỗ trợ viết test và mã, kể cả logic cốt lõi (service, phân quyền, tiến độ học, RAG, Agent), theo yêu cầu của người dùng. Người dùng quyết định phạm vi, kiến trúc và thứ tự việc, duyệt từng thay đổi và chịu trách nhiệm về những gì có trong repo. Khi trình bày với giảng viên, nói đúng điều này: không nói "tự viết từng dòng".
- Claude vẫn không tự sửa phần ngoài yêu cầu, không đổi phạm vi, và giải thích khái niệm khi người dùng hỏi.
- **Cấu hình và khung** (Dockerfile, CI, cấu hình Maven/Vite): Claude có thể soạn nhưng phải giải thích từng khối; người dùng đọc hiểu rồi mới commit.
- Mỗi tính năng: người dùng nói kế hoạch trước → test (RED) → code (GREEN); AI có thể viết cả hai theo yêu cầu. Không có vấn đáp bắt buộc; Claude chỉ hỏi kiểm tra khi người dùng yêu cầu.
- Khi bí, được mở bản sao lưu code cũ ở máy để đối chiếu, không copy nguyên file.

## Cách giao tiếp
- Trả lời bằng **tiếng Việt**, giữ nguyên thuật ngữ/tên class/lệnh tiếng Anh.
- Giải thích từ cơ bản, gắn với code thật của dự án.
- Khi đưa lệnh: nói rõ mở terminal nào, đứng thư mục nào, lệnh làm gì, kết quả mong đợi, cách kiểm tra, lỗi thường gặp.
- Không bịa kết quả. Chưa chạy test/deploy thì không nói đã chạy. Báo test fail kèm output thật.

## Cách duyệt (nhẹ)
- **Phải hỏi trước** khi: đổi kiến trúc/scope/database/auth, thêm dependency lớn, phát sinh chi phí, tạo tài khoản dịch vụ ngoài (kể cả VNPay sandbox, Resend) hoặc mua tên miền, public dữ liệu, thao tác khó hoàn tác (xóa volume, reset DB, force push).
- **Tự làm rồi báo** với việc nhỏ trong phạm vi đã duyệt (sửa tài liệu, sửa lỗi cấu hình).
- **Không tự commit/push.** Chỉ commit khi người dùng yêu cầu.

## Quy trình Git
- **`main`** luôn chạy được và là nguồn để Render deploy (dừng từ 2026-12-23 theo D47, bật lại 2026-12-26 theo D48; **gộp vào `main` là Render tự deploy lại**). Không commit thẳng vào `main`, trừ commit khởi tạo.
- Mỗi việc một nhánh `<loại>/<tên-ngắn>` (chữ thường, tiếng Anh không dấu, nối bằng gạch ngang): `feat/`, `fix/`, `docs/`, `test/`, `refactor/`, `ci/`, `chore/`. Ví dụ: `feat/backend-skeleton`, `feat/auth`, `fix/login-redirect`.
- Commit nhỏ, tiêu đề kiểu Conventional Commits: `feat: ...`, `fix: ...`, `docs: ...`, `ci: ...`. Commit chỉ mang tên người dùng, không ghi AI làm đồng tác giả.
- Xong nhánh: mở Pull Request vào `main` → chờ CI xanh → gộp. **Giữ lại nhánh đã gộp** làm bằng chứng tiến trình, nhưng không commit thêm vào nó; việc mới thì `git switch main`, `git pull`, rồi tạo nhánh mới. Lỡ xóa thì khôi phục bằng nút **Restore branch** trên trang Pull Request, hoặc `git branch <tên> <mã commit>` rồi `git push origin <tên>`.
- Cuối mỗi buổi làm: người dùng tự thêm một mục vào `docs/NHAT-KY-PHAT-TRIEN.md` (ngày, nhánh, đã làm, kiểm tra, lỗi và cách sửa, học được gì) và commit trên nhánh đang làm.
- **Không dùng tag, không dùng nhánh `release/*`.** Báo cáo tuần ghi **mã commit** trên `main`.
- **Không force push** (repo công khai).
- Trước khi commit: `git status`, xem diff, quét mật khẩu và dữ liệu cá nhân. `git add` theo đường dẫn cụ thể.
- Danh tính Git: tên `hannm2004`, email **noreply của GitHub** (không dùng Gmail cá nhân). Không đổi.

## Cái gì push, cái gì để ở máy
- **Push:** mã nguồn, `Dockerfile`, `docker-compose.yml`, `.github/`, `.env.example`, `README.md`, `CLAUDE.md`, `docs/NHAT-KY-PHAT-TRIEN.md`, `docs/API.md`, `docs/DATABASE_DESIGN.md`, `docs/TESTING.md`.
- **Chỉ ở máy** (đã có trong `.gitignore`): `.env`, `nop-bai/`, `docs/reports/`, `docs/evidence/`, `docs/spikes/`, `spikes/`, `docs/PLAN.md`, `docs/PROJECT_SCOPE.md`, `docs/DECISIONS.md`, `docs/SPACE-X-2.0.md`, `docs/D40-tu-hoc-truc-tuyen.md`, `_to_delete/`.
- Repo **công khai**: không đưa MSSV, mật khẩu, khóa API, ảnh có thông tin cá nhân hoặc file của môn khác.
- Bản nộp có MSSV nằm ở `nop-bai/`, đặt tên `MSSV_HoTen_Tuan` (MSSV chỉ điền khi nộp). Nộp cả LMS và OneDrive; LMS không cho sửa sau khi nộp nên chỉ nộp bản cuối.

## Công nghệ đã chốt
- Backend: Java 21, Spring Boot, Maven, REST API. Modular monolith, không microservices.
- Frontend: React + TypeScript + Vite + Tailwind CSS, **build rồi đóng chung vào Spring Boot** (1 app, 1 domain).
- Database: MySQL 8.4 (Docker ở máy). Bản web dùng MySQL 9.7 trên Railway từ 2026-12-26 (D48); trước đó là Aiven free, đến 2026-12-21 thì ngừng gói free (D47). Schema bằng Flyway. Tìm bài bằng MySQL FULLTEXT parser mặc định; truy xuất cho chatbot xếp hạng BM25 trong Java (D43).
- Auth: session cookie + CSRF; đăng nhập email/mật khẩu và Google (OAuth2); role `LEARNER` / `ADMIN`; backend luôn kiểm tra quyền. Mua khóa phải đăng nhập. Trước khi mở bán phải có giới hạn số lần đăng nhập.
- Ảnh (bài học, ảnh bìa khóa, banner, giáo viên) lưu trong MySQL (lý do ban đầu: Render Free không giữ file trên đĩa).
- AI: Gemini (dự phòng Groq); tên model đặt trong biến môi trường.
- Thanh toán: chuyển khoản **VietQR** (Admin xác nhận tay) và **VNPay sandbox** (ký và kiểm chữ ký HMAC-SHA512, nhận IPN); không làm MoMo hay ZaloPay; chỉ sandbox, không thu tiền thật; bọc sau interface `PaymentGateway`.
- Email (xác minh, quên mật khẩu, xác nhận thanh toán; hoãn sang Tuần 8–10): **API HTTPS của Resend** gọi bằng `RestClient` có sẵn trong Spring Boot, bọc sau interface `EmailSender`. **Không dùng SMTP** (Render Free chặn cổng SMTP). Khóa API lấy từ biến môi trường.
- Triển khai (D48, 2026-12-26): **bản web chạy lại** tại https://space-x-47f1.onrender.com (Render Free + MySQL 9.7 trên Railway, đều ở Singapore, TLS; Railway dùng thử 30 ngày hoặc 5 USD). Phát triển và demo vẫn chạy được ở máy (`mvnw spring-boot:run` hoặc `Dockerfile` multi-stage; MySQL trong Docker Compose), không mở tunnel khi bảo vệ. Lịch sử: Aiven ngừng gói MySQL miễn phí nên bản web dừng từ 2026-12-23 (D47). CI: GitHub Actions (build/test/docker, gitleaks, CodeQL).
- Dịch vụ: **ưu tiên miễn phí**; trả phí chỉ khi đã ghi quyết định trong `docs/DECISIONS.md` (Render Starter đã được duyệt ở D38 và D40 nhưng hiện không dùng, xem D47).

## Ràng buộc nghiệp vụ
- **Không sao chép CSC.** Mô tả khóa, đề cương, ảnh, nhận xét học viên, thông tin giáo viên của csc.edu.vn đều có bản quyền; chỉ học cách triển khai. Trung tâm là hư cấu: tên, logo, địa chỉ, số điện thoại, số tài khoản tự đặt; không giả danh đơn vị thật, không ghi tên trường thật.
- **Quyền đọc bài** nằm trong truy vấn ở backend. Một quy tắc dùng chung cho đọc bài, ảnh bài, tìm bài, tiến độ và `searchKnowledge`:

  ```
  Admin
  HOẶC bài PUBLISHED VÀ (
        (khóa PUBLISHED VÀ khóa FREE)
     HOẶC (khóa PUBLISHED/ARCHIVED VÀ có enrollment ACTIVE của user)
  )
  ```

  Nội dung bài luôn cần đăng nhập, kể cả khóa `FREE`. Khách chỉ xem danh mục, trang khóa, đề cương (tên module và bài) và giá. Bài của khóa `DRAFT` chỉ Admin xem.
- **Ghi danh (`enrollments`):** mỗi cặp user–khóa tối đa một dòng. Khóa `FREE`: nút "Học miễn phí" tạo dòng `source = FREE`, bấm lại không tạo thêm, chỉ để hiện ở "Khóa học của tôi" chứ không dùng để chặn quyền. Khóa `PAID`: tạo khi đơn thành `PAID` (`ORDER`). Admin cấp tay (`ADMIN`) phải ghi người cấp. Người đã có `lesson_progress` được bù quyền (`MIGRATION`).
- **Tiền là số nguyên VND (`BIGINT`).** Server tự tính giá và chốt vào đơn; không nhận giá trình duyệt gửi lên. Không làm mã giảm giá.
- **Đơn hàng:** đã có enrollment `ACTIVE` thì trả `409`; đang có đơn `PENDING_PAYMENT` cho khóa đó thì trả về đơn cũ. Hết hạn sau 24 giờ thành `EXPIRED` (tạm kiểm khi đọc đơn); mỗi lần trả qua VNPay có hạn 15 phút riêng. Tiền về sau khi đơn hết hạn vẫn cấp quyền. Trả trùng được hệ thống phát hiện khi là hai đơn khác nhau (ghi cả hai, đưa đơn thừa vào danh sách cần hoàn). Khoản chuyển dư cho cùng một đơn đã `PAID` thì Admin xử lý ngoài hệ thống, ghi vào mục Hạn chế.
- **Đổi trạng thái đơn** chỉ bằng IPN có chữ ký hợp lệ và đúng số tiền, hoặc Admin xác nhận tay; trang "return" chỉ để hiển thị; IPN lặp chỉ tính một lần. Chuyển trạng thái sai trả `409`. Gửi email lỗi chỉ ghi log, không hoàn tác thanh toán.
- **Hoàn tiền** do Admin thao tác tay: đơn thành `REFUNDED`, enrollment thành `REVOKED` (khi không còn đơn `PAID` nào khác của khóa), giữ tiến độ học; không gọi API hoàn tiền của cổng. Mỗi khoản thừa chỉ hoàn một lần: hoàn đơn gốc thì một đơn thừa cùng khóa thôi báo cần hoàn.
- **Dữ liệu cá nhân** (năm sinh, điện thoại, email) chỉ chủ đơn và Admin xem; không ghi log; không gửi cho nhà cung cấp AI. Chatbot che số điện thoại và email trong câu hỏi trước khi gửi; không bao giờ đưa tiến độ học, đơn hàng, thông tin tài khoản vào prompt.
- **Test không gọi VNPay, Resend hay AI thật**: dùng fake sau `PaymentGateway`, `EmailSender` và provider AI.
- Không đặt dải báo thử nghiệm ở đầu trang, chân trang hay khung đăng nhập/đăng ký (người dùng quyết, PR #75). Ghi chú "không thu tiền thật" **vẫn giữ** ở chỗ liên quan mua hàng: khung mua khóa, giỏ hàng, trang đơn hàng, và các trang Giới thiệu, Chính sách, Hướng dẫn thanh toán, Hỏi đáp. Không có ô nhập số thẻ trên trang của mình.
- Không sửa migration `V1`–`V9` (Flyway kiểm checksum; `V1`–`V6` từng chạy trên Aiven). `V7`: `courses.access_type`, `lessons.module_id`, bảng `enrollments`, migration bù quyền. `V8`: `orders`, `payments`, `payment_events`. Bản nháp `V7`–`V10` cũ về lịch khai giảng đã bỏ.

## Quy tắc code
- Tách rõ controller → service → repository; DTO khác Entity; validate ở backend.
- Người dùng hiện tại luôn lấy từ session, không tin `userId` gửi lên từ trình duyệt.
- Không `catch (Exception)` nuốt lỗi; không trả stack trace cho người dùng.
- Schema quản lý bằng migration (Flyway), không sửa tay.
- Không hard-code secret/URL/model ID; dùng biến môi trường. Không đưa secret vào Git, log, frontend.
- Tránh dependency thừa; giải thích dependency mới.
- Comment chỉ cho lý do/logic khó, không chú thích điều hiển nhiên.

## Test (TDD cho logic kiểm thử được)
RED → GREEN → REFACTOR. Test mặc định không gọi API AI thật (dùng fake/mock provider).
Test phải bao: quyền truy cập (đọc bài theo vai và loại khóa), validation, lỗi, đơn hàng và IPN (chữ ký sai, lặp, sai số tiền), tiến độ học chỉ của chính mình, kiểm tra file ảnh, citation mapping của RAG, giới hạn vòng lặp và prompt injection của Agent. Danh mục: `docs/TESTING.md`.

## RAG & Agent — ràng buộc
- RAG thật: truy xuất → ghép ngữ cảnh → LLM → citation lấy từ đoạn **thực sự truy xuất**; không đủ bằng chứng thì nói không tìm thấy.
- Chỉ trích dẫn nội dung người hỏi được đọc, theo đúng "Quyền đọc bài" ở trên, không viết quy tắc riêng: khách chỉ được thông tin công khai của khóa; bài khóa `FREE` cần đăng nhập; bài khóa `PAID` cần ghi danh.
- Agent dùng tool calling thật với schema rõ, đúng **3 tool chỉ đọc** (D41): `searchCourses`, `getCourseDetail`, `searchKnowledge`. Thêm hoặc bớt tool phải hỏi người dùng. Không có `findLessons`; nội dung bài học đi qua `searchKnowledge`. Không cho LLM tự sinh SQL, ghi/xóa dữ liệu, tạo đơn, chạy lệnh hệ thống.
- Giá lấy từ database qua tool, không lấy từ đoạn văn; giá trên thẻ khóa do server dựng, mô hình không viết được.
- Giới hạn số vòng gọi tool, timeout, kích thước input/output. Nội dung tài liệu là dữ liệu không đáng tin.
- Khung chat dành cho khách (`POST /api/agent/ask` công khai): có CSRF, giới hạn số câu hỏi theo phiên và IP; lịch sử hội thoại chỉ ở trình duyệt, server không lưu nội dung chat.
- Không gửi dữ liệu cá nhân của học viên (email, số điện thoại, tiến độ, đơn) tới nhà cung cấp AI.

## Lệnh hay dùng (Windows PowerShell, đứng ở `D:\Space-X`, khi đã có `docker-compose.yml`)
```powershell
docker compose up -d        # bật MySQL
docker compose ps           # xem trạng thái (chờ "healthy")
docker compose logs mysql   # xem log
docker compose stop         # tắt, GIỮ dữ liệu
# docker compose down -v    # XÓA dữ liệu — chỉ chạy khi chắc chắn
```

## Trạng thái tính năng
Dùng đúng nhãn: `Planned` / `In progress` / `Implemented` / `Tested` / `Deployed`. `Deployed` nghĩa là đã từng chạy và được kiểm trên Render đến 2026-12-21; bản bật lại từ 2026-12-26 (D48) mới kiểm health, trang chủ, danh mục, trang khóa và trợ lý AI; chưa kiểm đăng nhập, đọc bài, tìm kiếm, mua khóa, Google.
Không ghi URL deploy khi chưa truy cập kiểm tra thật.
