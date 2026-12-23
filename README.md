# Space-X

[![CI](https://github.com/hannm2004/Space-X/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hannm2004/Space-X/actions/workflows/ci.yml)

Website của **Trung tâm Tin học SPACE-X** (trung tâm hư cấu): nền tảng **tự học Tin học trực tuyến** bằng tiếng Việt. Đồ án chuyên ngành 11 tuần: danh mục khóa học, đọc và tìm bài, theo dõi tiến độ, mua khóa (thanh toán thử nghiệm), trợ lý AI trả lời kèm trích dẫn, trang quản trị. Môi trường thử nghiệm, không thu tiền thật.

**Bản chạy thật đã dừng (2026-12-23):** Aiven ngừng gói MySQL miễn phí (không tạo mới được từ 2026-11-06, dịch vụ cũ bị xóa cùng dữ liệu ngày 2026-12-21), nên bản trên Render (https://space-x-47f1.onrender.com) không còn database và không hoạt động. Ứng dụng chạy đầy đủ ở máy, xem mục [Chạy ở máy](#chạy-ở-máy). Dữ liệu production cũ (người dùng, đơn, tiến độ học) đã mất; dữ liệu mẫu nạp lại bằng script.

**Trước khi dừng (2026-12-21):** bản đã deploy có 10 khóa theo nhóm chương trình (3 khóa trả phí), mua khóa bằng chuyển khoản do Admin xác nhận và trợ lý AI trả lời kèm trích dẫn. Dữ liệu mẫu trong repo có 52 bài. Số liệu kiểm thử ở [docs/TESTING.md](docs/TESTING.md).

## Tính năng

| Nhóm | Tính năng | Trạng thái |
|---|---|---|
| Tài khoản | Đăng ký, đăng nhập, đăng xuất; đăng nhập bằng Google | Deployed |
| | Hồ sơ cá nhân, đổi mật khẩu | Deployed |
| Khóa học | Danh mục theo nhóm chương trình; lọc theo trình độ, thời lượng, học phí | Deployed |
| Học tập | Danh sách bài của khóa, ảnh bìa khóa | Deployed |
| | Đọc bài (Markdown, bảng, ảnh), tìm kiếm bài | Deployed |
| | Module bài học: nhóm bài trong khóa, đề cương công khai theo module; Admin quản lý module | Tested |
| | Bài trước/sau, đường dẫn, thời gian đọc, số bài của khóa | Tested |
| | Tiến độ học: hoàn thành bài, phần trăm theo khóa, học tiếp, học lại | Deployed |
| | Trợ lý AI: RAG trả lời kèm trích dẫn tới đúng mục, đúng quyền đọc bài; trả lời cả câu hỏi thanh toán, liên hệ, chính sách | Deployed |
| | AI Agent với 3 công cụ chỉ đọc (tìm khóa, chi tiết khóa, tìm trong bài) | Deployed |
| Trang | Menu đầu trang xổ danh mục; tin tức (bài cố định), hướng dẫn thanh toán, liên hệ | Tested |
| Mua khóa | Khóa miễn phí hoặc trả phí; quyền đọc bài theo loại khóa và ghi danh; giới hạn số lần đăng nhập sai | Tested |
| | Nút "Học miễn phí", "Khóa học của tôi" | Tested |
| | Đơn hàng, chuyển khoản VietQR do Admin xác nhận (thử nghiệm) | Deployed |
| | Giỏ hàng lưu ở trình duyệt, mỗi khóa một đơn | Tested |
| | Thanh toán thử qua VNPay sandbox (ký HMAC-SHA512, nhận IPN; cổng tắt khi chưa có mã sandbox, test dùng cổng giả) | Tested |
| | Email qua API HTTPS của Resend: xác nhận cho người mua và thư báo cho quản trị khi đơn đã thanh toán (tắt khi chưa cấu hình, test dùng bản giả) | Tested |
| | Đơn quá 24 giờ tự chuyển `EXPIRED` theo lịch (cộng với kiểm khi đọc đơn) | Tested |
| Quản trị | Dashboard thống kê | Deployed |
| | Quản lý khóa học (trạng thái, nhóm, trình độ, số giờ, học phí), bài học, ảnh và ảnh bìa | Deployed |
| | Quản lý người dùng: tìm, khóa/mở, đặt lại mật khẩu | Deployed |
| | Quản lý đơn hàng, xác nhận tiền, hoàn tiền | Tested |
| | Ghi danh: xem, cấp tay, thu hồi | Tested |
| | Nhóm chương trình: thêm, sửa, xóa | Tested |
| | Tổng quan bán hàng: doanh thu, đơn theo trạng thái, biểu đồ 14 ngày, khóa bán chạy | Tested |
| | Dựng lại chỉ mục tri thức (API) | Tested |
| Hệ thống | Giao diện sáng/tối, kiểm tra sống `GET /api/health` | Deployed |

Nhãn: `Planned` → `In progress` → `Implemented` → `Tested` → `Deployed`. `Deployed` nghĩa là đã từng chạy và được kiểm trên bản Render đến 2026-12-21; hiện không còn bản deploy nào (xem đầu trang). Ngoài phạm vi: lớp học và lịch khai giảng, giữ chỗ, chứng nhận, mã giảm giá, trang quản trị bài viết, MoMo, ZaloPay, đăng nhập Facebook. Thanh toán chỉ chạy thử nghiệm, không thu tiền thật.

**Hạn chế đã biết:**

- Hệ thống chỉ phát hiện trả trùng khi là hai đơn khác nhau. Khoản chuyển dư cho cùng một đơn đã thanh toán không được ghi trong hệ thống; quản trị viên xử lý ngoài hệ thống.
- Chưa làm: thanh toán tại quầy, ưu đãi học phí, tra cứu điểm.
- Email chỉ liên quan thanh toán; chưa có xác minh email và email tự đặt lại mật khẩu. Chưa có tên miền đã xác minh ở Resend nên thư chỉ tới được hộp thư của chủ tài khoản Resend; thư cho người mua khác bị từ chối (chỉ ghi log, đơn không bị ảnh hưởng).
- VNPay sandbox chưa thử thật vì chưa có mã; mới kiểm bằng cổng giả.
- Trợ lý AI có thể trả lời chậm (đã đo một câu 26 giây, giới hạn 45 giây) khi model chính quá tải.
- Không có bản chạy công khai thường trực: Aiven ngừng gói MySQL miễn phí (D47) nên ứng dụng chỉ chạy ở máy, và chỉ truy cập được từ ngoài khi máy đang bật kèm tunnel. Dữ liệu production cũ đã mất.
- Trang Liên hệ chỉ có địa chỉ email hư cấu của quản trị viên, nên bản chạy thử chưa có kênh thật để xin cấp lại mật khẩu ngoài trang góp ý công khai.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Java 21, Spring Boot, Spring Security, Spring Data JPA, Flyway, Maven |
| Frontend | React, TypeScript, Vite, Tailwind CSS (build rồi đóng chung vào Spring Boot: 1 ứng dụng, 1 địa chỉ) |
| Database | MySQL 8.4 (Docker ở máy; Aiven đã dùng ở production đến 2026-12-21 rồi ngừng gói free); tìm bài bằng FULLTEXT |
| Xác thực | Session cookie + CSRF; email và mật khẩu hoặc Google (OAuth2); vai trò `LEARNER`, `ADMIN` |
| AI | Gemini API (tool calling); truy xuất đoạn xếp hạng BM25 trong Java |
| Triển khai | Docker, GitHub Actions (build/test, gitleaks, CodeQL); Render đã dùng, hiện dừng vì không còn database miễn phí |

## Lộ trình

| Tuần | Nội dung | Trạng thái |
|---|---|---|
| 1–2 | Use case, ERD, API; khung Spring Boot + React, Dockerfile, CI, deploy | Done |
| 3 | Database + Flyway, xử lý lỗi, test tích hợp; tài khoản và phân quyền | Done |
| 4 | API khóa học, bài học; Admin quản lý bài và ảnh; dữ liệu mẫu | Done |
| 5 | Giao diện đọc bài và tài khoản, tìm kiếm, tiến độ học, quản lý người dùng | Done |
| 6 | Dashboard, đăng nhập Google, giao diện quản trị, thiết kế lại giao diện, nội dung lớp 6–12, ảnh bìa | Done |
| 7 | Chuyển sang Trung tâm Tin học SPACE-X, danh mục khóa; bản chạy được tối thiểu của mua khóa và chatbot (đến 29/11) | Done |
| 8 | Làm kỹ ghi danh, đơn hàng, thanh toán thử nghiệm, hoàn tiền, email (chưa làm xác minh email, quên mật khẩu) | Done |
| 9 | Module bài học, danh mục và trang khóa, làm kỹ chatbot RAG | Done |
| 10 | Làm kỹ AI Agent, VNPay sandbox (chưa thử thật), doanh thu trên dashboard | Done |
| 11 | Dừng thêm tính năng: kiểm thử, rà soát bảo mật, báo cáo | In progress |

## Chạy ở máy

Yêu cầu: Docker Desktop, Java 21, Node 24. Dùng PowerShell, đứng ở thư mục gốc dự án.

```powershell
# 1. Cấu hình và bật MySQL
Copy-Item .env.example .env      # mở .env, đặt mật khẩu; DB_USERNAME, DB_PASSWORD phải trùng MYSQL_USER, MYSQL_PASSWORD
docker compose up -d             # chờ cột STATUS của "docker compose ps" có "(healthy)"

# 2. Backend (cổng 8080)
cd src\backend
.\mvnw spring-boot:run           # kiểm tra: http://localhost:8080/api/health -> {"status":"UP"}

# 3. Frontend (terminal khác; /api được chuyển sang cổng 8080)
cd src\frontend
npm install
npm run dev                      # http://localhost:5173

# 4. Nạp dữ liệu mẫu (10 khóa, 52 bài) khi backend đang chạy
.\scripts\seed-sample-data.ps1 -FromEnv -DryRun   # xem trước, chưa tạo gì
.\scripts\seed-sample-data.ps1 -FromEnv           # nạp thật
```

Trợ lý AI cần `GEMINI_API_KEY` và `GEMINI_MODEL` trong `.env`; thiếu thì khung chat báo lỗi, phần còn lại chạy bình thường. Ngày 2026-11-29 `gemini-3.5-flash` quá tải (`503`, quá thời gian chờ), `gemini-3.5-flash-lite` trả lời được. Khi model chính lỗi hoặc quá chậm, cả lượt hỏi được hỏi lại bằng `GEMINI_FALLBACK_MODEL` (mặc định `gemini-3.5-flash-lite`; đặt rỗng hoặc trùng model chính thì tắt dự phòng và lúc khởi động có cảnh báo trong log). Đăng nhập Google chỉ bật khi `.env` có `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`. Script nạp chạy lại an toàn (khóa và bài đã có theo `slug` thì bỏ qua); muốn nạp lên bản deploy thì thêm `-BaseUrl https://<địa-chỉ>` và gõ `yes` khi được hỏi.

Email là tùy chọn: đặt `RESEND_API_KEY` và `EMAIL_FROM` để gửi thư; đặt thêm `EMAIL_ADMIN_NOTIFY` để nhận thư báo khi có đơn đã thanh toán. Ứng dụng tự đọc `.env`, nên chạy ở máy có khóa thì thư gửi thật; khi chạy test email luôn tắt.

**Kiểm thử**

```powershell
cd src\backend ; .\mvnw test                      # test tích hợp tự bật MySQL bằng Testcontainers, cần Docker Desktop
cd src\frontend ; npm test ; npm run lint ; npm run build
```

Máy ít RAM nên chạy hai đợt: `.\mvnw test "-Dtest=!*IntegrationTest"` rồi `.\mvnw test "-Dtest=*IntegrationTest"`.

## Quy trình phát triển

- `main` luôn chạy được; mỗi việc làm trên một nhánh `feat/...` hoặc `fix/...`, mở Pull Request, chờ CI xanh rồi gộp.
- Commit nhỏ, theo Conventional Commits. Không đưa mật khẩu, khóa API hay dữ liệu cá nhân lên repo công khai.
- Mỗi buổi làm việc ghi trong [current-state.md](current-state.md). Quy tắc chi tiết: [CLAUDE.md](CLAUDE.md).

## Tài liệu

- [docs/API.md](docs/API.md) — danh sách API và quyền
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) — ERD, ràng buộc, quy tắc nghiệp vụ
- [docs/TESTING.md](docs/TESTING.md) — danh mục test và số liệu kiểm thử
- [current-state.md](current-state.md) — nhật ký phát triển theo ngày
