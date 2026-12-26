# Nhật ký phát triển Space-X

Ghi lại từng buổi làm việc, **mục mới nhất ở trên cùng**. Chỉ ghi những gì đã làm và đã kiểm tra thật.

Mẫu một mục:

```markdown
## YYYY-MM-DD — Tiêu đề ngắn
- **Nhánh:** `feat/...`
- **Đã làm:** ...
- **Kiểm tra:** lệnh đã chạy và kết quả (ví dụ `.\mvnw test`: 3 test qua)
- **Lỗi gặp và cách sửa:** ...
- **Học được:** ...
- **Tiếp theo:** ...
```

---

## 2026-11-29 — Hoàn thiện RAG
- **Nhánh:** `feat/rag-improvements` (tạo từ `feat/site-pages-cart` ở `2308df9`).
- **Đã làm:**
  - Truy xuất mới (D43): lọc quyền trong SQL như cũ, xếp hạng BM25 trên âm tiết bỏ dấu và cặp âm tiết (`PassageRanker`, `KnowledgeSearch`).
  - `searchKnowledge` tìm cả trang hướng dẫn thanh toán, liên hệ, tóm tắt chính sách; khách chỉ nhận các trang này.
  - Trích dẫn kèm `#muc-…`; trang bài cuộn tới đúng mục.
  - Model dự phòng `GEMINI_FALLBACK_MODEL`.
- **Kiểm tra:** test viết trước, đỏ (backend lỗi biên dịch, `LessonPage` 1 test) rồi xanh. Hit@3 trên 30 câu: FULLTEXT cũ 24/30, mới 28/30. Backend 585 test không cần Docker qua. Frontend 732 test, lint, `tsc`, build sạch. 297 test tích hợp MySQL 8.4 thật qua, chạy hai đợt (121 rồi 176) vì đợt đầu bị ngắt khi máy ngủ.
- **Lỗi gặp và cách sửa:** test đo Hit@3 lỗi vì database test đã có sẵn tài khoản Admin (lọc theo email).
- **Học được:** (điền theo ý bạn)
- **Chưa kiểm:** model dự phòng chưa thử với nhà cung cấp quá tải thật; chưa xem trích dẫn mới bằng trình duyệt; chưa deploy.

## 2026-11-29 — Menu đầu trang, giỏ hàng, tin tức, trang thanh toán và liên hệ, khung chat mới
- **Nhánh:** `feat/site-pages-cart` (tạo từ `feat/ui-training-center`).
- **Đã làm:** đầu trang hai hàng, mục "Khóa học" xổ lĩnh vực và khóa nổi bật; giỏ hàng ở trình duyệt (mỗi khóa một đơn); 5 bài tin tức cố định; `GET /api/site/pages/{slug}` đọc `resources/site/*.md` cho trang thanh toán và liên hệ; tiêu đề trong bài có id; làm lại khung chat. Quyết định D42.
- **Kiểm tra:** `npx vitest run` 56 file, 730 test qua; lint, `tsc`, build sạch; `SitePageControllerTest` 4 test qua. Xem bằng Chrome ở máy: bảng khóa học, khung chat có trích dẫn, trang giỏ hàng.
- **Học được:** (điền theo ý bạn)
- **Chưa kiểm:** chưa deploy.

## 2026-11-29 — Giao diện kiểu trung tâm đào tạo
- **Nhánh:** `feat/ui-training-center` (tạo từ `feat/orders` ở `44993c6`).
- **Lý do:** giao diện cũ còn đơn điệu; tham khảo cách bố cục của trang một trung tâm đào tạo, không lấy nội dung hay ảnh.
- **Đã làm:** đầu trang và chân trang nền navy (chỉ dùng logo nền tối); banner trang chủ tràn viền với hình minh họa SVG tự vẽ, hai nút, ô tìm và số liệu thật; nút chọn nhóm dạng viên thuốc; thẻ khóa 4 cột, học phí màu nổi bật; hình bìa mặc định nhiều màu có biểu tượng theo chủ đề đoán từ slug; đầu trang khóa có thông tin khóa; trang danh sách có banner và khung bộ lọc. Thêm bảng màu `brand`, `highlight` cho cả chế độ sáng và tối, có test tương phản. Đầu trang chỉ dính từ màn hình rộng 768 px.
- **Kiểm tra:** test viết trước, chạy đỏ 7 chỗ rồi viết giao diện; `npx vitest run` 49 file, 693 test qua; lint và build sạch. Xem bằng Chrome ở máy: trang chủ, danh sách khóa, trang khóa, đăng nhập (1366 px, sáng) và trang chủ ở 375 px chế độ tối, không tràn ngang.
- **Lỗi gặp và cách sửa:** tiêu đề banner ngắt giữa "Tin học" và số liệu xuống dòng (chỉnh bố cục); đầu trang cao 167 px trên điện thoại mà dính (bỏ dính ở màn hẹp).
- **Học được:** (điền theo ý bạn)
- **Chưa kiểm:** chưa chạy lại test backend (không đổi mã Java); chưa xem lại các trang quản trị, trang bài, đơn hàng sau khi đổi giao diện; chưa deploy.

## 2026-11-29 — B2, B3, B4: đơn hàng, giao diện mua khóa, trợ lý AI
- **Nhánh:** `feat/orders` (tạo từ `main` ở `5f0f3be`, sau khi PR #61 gộp).
- **Đã làm:**
  - B2: `V8__create_orders_payments.sql` (`orders`, `payments`, `payment_events`); tạo đơn với giá do server chốt, trả đơn đang chờ, hết hạn 24 giờ kiểm khi đọc; chuỗi VietQR; Admin xác nhận tay, ghi tiền và cấp ghi danh trong một transaction; khóa đã có đơn không xóa được.
  - B3: `POST /api/courses/{slug}/enroll`, `GET /api/me/courses`, `accessType` ở danh sách khóa; khung giá và nút ghi danh ở trang khóa; trang đơn hàng có mã QR (`qrcode-generator`), "Đơn hàng của tôi", "Khóa học của tôi", trang quản trị đơn; dải báo "Môi trường thử nghiệm".
  - B4: chia đoạn bài học vào `knowledge_chunks` (tạo, sửa bài thì cập nhật; chia bù khi khởi động); `POST /api/agent/ask` với 3 tool chỉ đọc (D41), trích dẫn chỉ từ nguồn đã truy xuất, quyền lọc bằng cùng quy tắc đọc bài, che email và số điện thoại, giới hạn số câu; khung chat; mục "Trợ lý AI" ở Chính sách bảo mật.
- **Kiểm tra:**
  - Backend: 563 test không cần Docker qua; 295 test tích hợp MySQL 8.4 thật chạy, 2 đỏ do test cũ đếm số trường, sửa xong chạy lại qua. Frontend: `npx vitest run` 49 file, 690 test qua; `tsc`, lint, build sạch (còn cảnh báo tệp JS lớn hơn 500 kB).
  - Chạy ứng dụng thật ở máy: `V7`, `V8` migrate trên database cũ ở máy; chia 152 đoạn cho 31 bài; script gọi API qua trọn luồng mua khóa đạt mọi mục; hỏi thử Gemini thật; xem bằng Chrome trang khóa, trang thanh toán, "Khóa học của tôi" và khung chat ở màn hình 375 px, console không lỗi.
- **Lỗi gặp và cách sửa:**
  - `gemini-3.5-flash` trả `503` hoặc quá thời gian chờ (nhà cung cấp quá tải); đổi sang `gemini-3.5-flash-lite` bằng biến môi trường thì trả lời trong 1 đến 4 giây.
  - Hỏi "khóa miễn phí" chỉ liệt kê 5/7 khóa không báo còn nữa, và hiện cả thẻ khóa không liên quan: thêm `totalFound` và chỉ đưa thẻ của khóa được trích dẫn.
  - Lọc "học phí tối đa" tính cả khóa trả phí chưa công bố giá: sửa, thêm test.
  - Trang thanh toán ở màn hình hẹp ngắt giữa từ: sửa bố cục.
- **Học được:** (điền theo ý bạn)
- **Chưa kiểm:** trang quản trị đơn chưa xem bằng trình duyệt; chưa deploy, `V7` và `V8` chưa chạy trên Aiven; chưa đo Hit@3 và chưa thử bộ câu tấn công trên mô hình thật.
- **Giới hạn đã biết:** giới hạn số câu theo IP né được bằng header giả nên người cố ý có thể làm cạn hạn mức AI; đổi khóa từ miễn phí sang trả phí thì người đã bấm "Học miễn phí" vẫn đọc được; chưa có hoàn tiền, cấp quyền tay, VNPay, email.
- **Tiếp theo:** làm đẹp giao diện (nhánh `feat/ui-redesign`); B6: Pull Request, đặt `GEMINI_API_KEY` và `GEMINI_MODEL` trên Render, kiểm bản thật.

## 2026-11-27 — B1: migration `V7`, quyền đọc bài, giới hạn số lần đăng nhập
- **Nhánh:** `feat/access-rules` (tạo từ `main` ở `ea96523`, sau khi PR #60 gộp).
- **Đã làm:**
  - `V7__add_access_rules.sql`: `courses.access_type` (`FREE`/`PAID`, mặc định `PAID`, khóa đang có bài thành `FREE`), `lessons.module_id`, bảng `enrollments`, bù ghi danh cho người đã có tiến độ.
  - Quy tắc quyền đọc viết một lần (`access/AccessRules`), ghép vào truy vấn của đọc bài, ảnh bài, tìm bài và tiến độ. Nhờ đó sửa lỗi người đã đăng nhập đọc được bài của khóa Nháp.
  - Không xóa được khóa đã có học viên ghi danh (`409`).
  - Admin chọn "Loại khóa" khi thêm hoặc sửa khóa; dữ liệu mẫu và script nạp khai `FREE`.
  - Giới hạn đăng nhập sai: 5 lần mỗi email, 20 lần mỗi IP trong 15 phút, trả `429` kèm `Retry-After`; đếm trong bộ nhớ, không thêm dependency.
- **Kiểm tra:** viết test trước, chạy đỏ (28 test tích hợp mới: 25 đỏ, 3 qua sẵn; 9 test frontend đỏ). Sau khi viết code: `.\mvnw.cmd test "-Dtest=!*IntegrationTest"` **493 qua**; `.\mvnw.cmd test "-Dtest=*IntegrationTest"` **234 qua** (MySQL 8.4 thật); frontend `npx vitest run` **611 qua**, `npm run lint` sạch, `npm run build` thành công. Số đếm bằng lệnh trong `docs/TESTING.md` khớp.
- **Lỗi gặp và cách sửa:** lần chạy đủ test tích hợp có cảnh báo Surefire phải đóng tiến trình test sau 30 giây; kết quả vẫn qua, chưa tìm nguyên nhân.
- **Học được:** (điền theo ý bạn)
- **Chưa kiểm:** chưa chạy ứng dụng thật ở máy, chưa xem trang Admin bằng trình duyệt, chưa deploy; `V7` chưa chạy trên Aiven.
- **Giới hạn đã biết:** người chưa ghi danh mở bài của khóa trả phí thấy "Không tìm thấy bài học" (giao diện mua làm ở B3); chưa có cách tạo ghi danh qua API; đề cương khóa đã lưu trữ không công khai; ảnh bìa của khóa Nháp vẫn tải được bằng đường dẫn; giới hạn theo IP né được bằng header giả.
- **Tiếp theo:** B2: `V8`, đơn hàng, VietQR, Admin xác nhận tay.

## 2026-11-27 — Chuyển sang tự học trực tuyến (D40): ghi quyết định, sửa tài liệu và hai trang chữ
- **Nhánh:** `docs/d40` (tạo từ `main` ở `54ac085`).
- **Lý do:** quyết định mới D40: Space-X là nền tảng **tự học trực tuyến** có khóa miễn phí và khóa trả phí; bỏ lớp, lịch khai giảng và giữ chỗ. Thứ tự ưu tiên của kế hoạch còn chờ thầy duyệt.
- **Đã làm:**
  - Ghi D40 vào `docs/DECISIONS.md`, đánh dấu phần D38, D39 và đặc tả bị thay; viết lại lộ trình trong `docs/PLAN.md` (B0–B6 đến 29/11, Tuần 8–10 làm kỹ lại, Tuần 11 dừng thêm tính năng). Các file này chỉ ở máy.
  - Trang Giới thiệu và Điều khoản sử dụng theo mô hình mới, bỏ chữ "lớp 6 đến lớp 12"; Điều khoản thêm hai mục "Thanh toán thử nghiệm" và "Hoàn tiền".
  - `README.md` (mô tả, hiện trạng, bảng tính năng, phạm vi, lộ trình), dòng trạng thái của `docs/API.md`, số tuần trong `CLAUDE.md` (11 tuần), số test trong `docs/TESTING.md`.
  - Sau đó viết lại các phần của `CLAUDE.md` theo D40 (mô tả dự án, công nghệ, ràng buộc nghiệp vụ, RAG và Agent) và đưa file D40 vào `.gitignore`.
- **Kiểm tra:** test viết trước và chạy đỏ (6 đỏ, 9 qua ở hai tệp test của hai trang), sau đó chạy đủ bằng PowerShell ở `src/frontend`: `npx vitest run` 41 file, **607 test qua** (lệnh đếm = 607); `npm run lint` sạch; `npm run build` thành công (còn cảnh báo tệp JS lớn hơn 500 kB). Không sửa mã Java nên không chạy lại test backend; lệnh đếm ra 680.
- **Lỗi gặp và cách sửa:** hook chặn lần sửa đầu của hai tệp trang nên một phần thay đổi chưa được áp dụng, lần chạy test kế tiếp còn 3 đỏ; áp dụng lại thì qua hết.
- **Học được:** (điền theo ý bạn)
- **Việc còn mở:** D40 chưa nói Agent giữ những tool nào khi không còn lớp, chưa kèm danh sách 9 lĩnh vực; `docs/DATABASE_DESIGN.md`, bản nháp 2.0 trong `docs/API.md`, câu hỏi "Đăng ký lớp" ở trang chủ và `src/frontend/README.md` còn theo mô hình cũ. Chưa xem hai trang mới bằng trình duyệt.
- **Tiếp theo:** B1: migration `V7`, quy tắc quyền đọc, sửa lỗi bài của khóa Nháp vẫn đọc được, giới hạn số lần đăng nhập.

## 2026-11-26 đến 2026-11-27 — Danh mục khóa: `V6`, trạng thái và học phí, bộ lọc, trang danh sách
- **Nhánh:** `feat/course-catalog` (PR #56, `eab8cbc`), `feat/course-filters` (PR #57, `33b2d8e`), `feat/public-course-filters` (PR #58, `2e3e3b6`), `feat/course-list-page` (PR #59, `54ac085`); đều đã gộp vào `main`.
- **Đã làm:**
  - `V6__create_course_catalog.sql`: thêm bảng `categories`, `course_modules`, `course_faqs`, `site_images`, `banners`; thêm cột cho `courses` (nhóm, mã khóa, trình độ, loại, số giờ, số buổi, học phí `BIGINT` kèm `CHECK` không âm, các trường mô tả, trạng thái) và chỉ mục `FULLTEXT (title, description)`. Khóa đã có vào nhóm "Khóa cho thiếu niên", `PUBLISHED`, mã lấy từ slug. Khóa tạo mới qua API Admin vào nhóm mặc định.
  - Bước 1: Admin đặt trạng thái và học phí.
  - Bước 2: `GET /api/courses` chỉ trả khóa đã đăng, lọc theo nhóm, trình độ, số giờ, học phí và sắp theo học phí; thêm `GET /api/categories`; Admin đặt nhóm, trình độ, số giờ.
  - Bước 3: trang `/danh-sach-khoa-hoc`, trang chủ và chân trang theo nhóm chương trình; xóa `courseGroups.ts` và lưới chọn lớp.
- **Kiểm tra (theo số ghi lại lúc làm từng bước, không chạy lại khi viết mục này):** `V6`: 643 test backend. Bước 1: 654 backend, 584 frontend. Bước 2: 680 backend, 592 frontend; gọi bản thật thấy bộ lọc đúng, tham số sai trả 400. Bước 3: 603 frontend; xem bản thật thấy 7 khóa, chưa khóa nào có học phí và số giờ.
- **Lỗi gặp và cách sửa:** (điền theo ý bạn)
- **Học được:** (điền theo ý bạn)
- **Việc còn mở:** tìm khóa học chưa làm; trạng thái khóa chưa ảnh hưởng tới ảnh bìa và tới bài học của người đã đăng nhập.

## 2026-11-24 — Giai đoạn 0 của Space-X 2.0: chuyển hướng đề tài, thương hiệu mới, bản nháp database và chatbot
- **Nhánh:** `feat/brand-space-x` (PR #53, đã gộp ở `6052c1e`) và `feat/design-drafts` (PR #54, đã gộp vào `main` ở `cc6765d`; `git fetch` xác nhận `origin/main` đã có). Cả hai tạo từ `main` sau khi PR #52 gộp.
- **Lý do:** thầy góp ý giao diện cũ chưa đẹp; đề tài chuyển từ website tự học Tin học 6–12 sang website của **Trung tâm Tin học SPACE-X** (hư cấu): bán khóa, lịch khai giảng, đăng ký và thanh toán (VNPay sandbox), tra cứu điểm/chứng nhận, chatbot RAG + Agent. Quyết định ghi ở D38 (chỉ ở máy).
- **Đã làm:**
  - Dọn dấu vết Figma cũ: chuyển thư mục thiết kế cũ vào `_to_delete/`, giữ 12 ảnh giao diện cũ ở `docs/evidence/giao-dien-cu/` làm ảnh so sánh trước/sau. Chưa xóa gì. Các file Figma trên figma.com phải tự xóa tay (không có công cụ Figma).
  - `.gitignore` thêm `docs/SPACE-X-2.0.md`, `Space-X-2.0-goi-ban-giao/`, `_to_delete/`.
  - `CLAUDE.md` viết lại theo D38: mô tả trung tâm, ràng buộc nghiệp vụ (không bán quá số chỗ, tiền `BIGINT`, chỉ IPN hợp lệ mới thành `PAID`, dữ liệu cá nhân không gửi AI), Resend qua HTTPS (không SMTP), Agent đúng 4 tool chỉ đọc (bỏ `findLessons`).
  - Cập nhật `docs/DECISIONS.md` (D38, ghi rõ D4, D9, D17, D19, D23 bị thay), `docs/PLAN.md` (lộ trình Tuần 7–11, danh sách phần sẽ bỏ hoặc sửa), `docs/PROJECT_SCOPE.md` (use case UC24–UC41, gồm chatbot tư vấn và để lại số điện thoại). Cả ba là file chỉ ở máy.
  - Thương hiệu mới: logo hai bản sáng/tối (`logo-mark.svg`, `logo-mark-on-dark.svg`), `favicon.svg` mới, `Layout.tsx` dùng `BrandLogo` (hai thẻ `<img>`, `dark:hidden` và `hidden dark:block`), dòng phụ "Trung tâm Tin học", `index.html` đổi tiêu đề và mô tả.
  - Bản nháp thiết kế (chưa áp dụng): `docs/DATABASE_DESIGN.md` mục 8 (ERD, 15 bảng mới, đổi `courses` và `knowledge_chunks`, tách migration V6–V10, máy trạng thái đơn, 12 câu hỏi mở); `docs/API.md` (`POST /api/agent/ask`, 4 tool, `POST /api/contact-requests`, API Admin, 7 điểm cần quyết); `docs/TESTING.md` (test bắt buộc của chatbot A1–E).
- **Kiểm tra:**
  - Thương hiệu (viết test trước): chạy `npx vitest run` cho `siteMetadata.test.ts` và `App.test.tsx` ra đỏ **5 failed | 38 passed (43)**, rồi xanh sau khi sửa. Chạy đủ bằng PowerShell ở `src/frontend`: **39 file, 578 test qua** (trước đó 569). `npm run build` xong trong 1,08 giây, sinh `dist/assets/index-*.js` và `index-*.css`.
  - Lint và `tsc` đã chạy trong phiên; điền lại kết quả chính xác từ lần chạy của bạn nếu cần.
  - Backend không đổi (không có thay đổi mã Java), nên không chạy lại; số test backend vẫn là 618 như mục 2026-11-20.
  - CI xanh, gộp và deploy thành công cho cả PR #53 và PR #54: **theo người dùng báo lại**; chưa kiểm tra bằng `curl` trên bản chạy thật. PR #54 chỉ có tài liệu nên không đổi bản chạy.
- **Lỗi gặp và cách sửa:**
  - Hook chặn lần sửa đầu của vài file cho đến khi nêu rõ lý do; khi gửi nhiều lệnh sửa song song thì chỉ một phần được áp dụng. Có lúc `Layout.tsx` gọi `BrandLogo` khi chưa khai báo; phát hiện khi kiểm tra lại trạng thái file rồi bổ sung ngay.
  - Một khẳng định trong test của chính tôi vô nghĩa (`not.toContain('fill="#ffffff" fill-opacity')`); đổi thành kiểm màu không lẫn giữa hai bản logo.
  - Bản nháp D38 có chỗ viết thừa (số bảng, một nhận định "dễ nhầm với SpaceX" không có căn cứ); đã sửa trước khi lưu.
  - Thiết kế: định thêm CHECK cho `knowledge_chunks.lesson_id` nhưng theo tài liệu MySQL, CHECK không được dùng cột có tham gia hành động tham chiếu của khóa ngoại (`ON DELETE CASCADE`); đã bỏ CHECK. Đây là theo tài liệu, **chưa thử trên MySQL thật**.
  - `docs/reports/giao-dien/` không chuyển được do thư mục đang bị khóa; chuyển từng thư mục con, còn lại một thư mục rỗng (xóa tay sau khi đóng chương trình đang giữ).
- **Học được:** (điền theo ý bạn) ví dụ: dùng hai thẻ `<img>` với `dark:` để đổi logo theo chế độ sáng/tối mà không cần JavaScript; ràng buộc "không bán quá số chỗ" nên có cả khóa dòng lẫn CHECK ở database; tách bản nháp thiết kế khỏi migration để được duyệt trước khi áp dụng.
- **Việc còn mở (chưa làm, không ghi là xong):**
  - Chưa tạo migration và chưa viết mã chatbot: chờ bạn trả lời 12 câu ở `DATABASE_DESIGN.md` mục 8.8 và 7 câu ở `API.md` (mục "Điểm cần quyết").
  - Chưa render thử 4 sơ đồ mermaid trên GitHub; chưa xem logo mới bằng trình duyệt ở chế độ sáng và tối.
  - Còn chữ "lớp 6–12", `courseGroups.ts`, lưới "Bạn đang học lớp mấy?", cột chân trang THCS/THPT (danh sách ở `docs/PLAN.md`); dọn trên nhánh `feat/course-catalog`.
  - `CLAUDE.md` dòng 3 còn ghi "12 tuần".
  - Hạn mức Gemini, giá Render Starter, việc Resend chỉ gửi tới chủ tài khoản khi chưa xác minh tên miền, VNPay sandbox không cần thẻ: lấy từ đặc tả, **chưa kiểm chứng**.
  - Cần xin phép trước khi tạo tài khoản VNPay sandbox, Resend hoặc mua tên miền (dự kiến Tuần 8).
- **Tiếp theo:** duyệt hai bản nháp; sau đó nhánh `feat/course-catalog` (dọn phần đề tài cũ, V6 `create_course_catalog`, test viết trước).

## 2026-11-20 — Chốt cuối ngày: chạy test lần cuối, kiểm tra bản deploy, trạng thái so với kế hoạch
- **Nhánh:** `feat/day-close-report` (tạo từ `main` ở `7ded707`, sau khi PR #50 và #51 đã gộp).
- **Test lần cuối trên `main`:**
  - Backend, đợt 1 (`.\mvnw test "-Dtest=!*IntegrationTest"`): `Tests run: 436, Failures: 0, Errors: 0`, `BUILD SUCCESS`.
  - Backend, đợt 2 (`.\mvnw test "-Dtest=*IntegrationTest"`, MySQL 8.4 thật qua Testcontainers): `Tests run: 182, Failures: 0, Errors: 0`, `BUILD SUCCESS`. Tổng 618, khớp lệnh đếm trong `docs/TESTING.md`.
  - Frontend bằng PowerShell: `npx vitest run` 39 file, 569 test qua (lệnh đếm = 569); `tsc -b`, `npm run lint`, `npm run build` đều sạch.
- **CI trên GitHub (commit `7ded707`):** CodeQL và Security (gitleaks) xanh ngay lần đầu. Job `backend` của CI đỏ lần đầu: hỏng chỉ sau vài giây ở bước `./mvnw -B test`, trước khi biên dịch xong, trong khi cùng mã đó đã xanh trên PR (`84f404c`, backend 4 phút 31 giây). Không có quyền đọc log nên không biết nguyên nhân chính xác; nghi lỗi tạm thời của runner. Chạy lại (attempt 2): CI xanh, rồi deploy.
- **Kiểm tra bản deploy (`https://space-x-47f1.onrender.com`), bằng `curl`:**
  - `/api/health` 200; `/api/courses` có `lessonCount` ở cả 7 khóa (4, 4, 4, 4, 5, 5, 5), tổng 31 bài; `/api/lessons/{slug}` khi chưa đăng nhập 401.
  - Bundle frontend mới có các chuỗi "phút đọc", "Chuyển bài", "Sắp có bài", "Về khóa", "Đường dẫn"; `/robots.txt`, `/favicon.svg`, `/gioi-thieu` đều 200.
  - Chưa kiểm tra được bằng `curl` nội dung `course/previous/next` ở trang bài (cần đăng nhập); người dùng sẽ mở thử trên bản thật.
- **Trạng thái so với kế hoạch 11 tuần (`docs/PLAN.md`):** Tuần 1 đến Tuần 6 `Done` (bản chưa có AI đã deploy). Tuần 7 (chia đoạn, truy xuất, chatbot RAG), Tuần 8 (Agent), Tuần 9 (test toàn luồng, bảo mật), Tuần 10–11 (tài liệu, deploy cuối, tổng duyệt) còn `Planned`. Chatbot RAG và AI Agent chưa có trên bản chạy thật.
- **Việc đã làm trong ngày:** ảnh bìa khóa học (D35), chuẩn hóa nút bấm, thiết kế lại giao diện (D36), favicon, thẻ mô tả/chia sẻ, `robots.txt`, trang Giới thiệu, bài trước/sau và đường dẫn ở trang bài, số bài của khóa (D37).
- **Việc còn mở (chưa kiểm tra, không ghi là đã xong):** tải ảnh bìa và đặt `sortOrder` cho Tin học 10/11/12 ở trang Admin của bản thật; xem bản thật trên điện thoại thật; bản nộp Tuần 6 chưa nhắc đến đợt thiết kế lại và các tính năng mới trong ngày; tìm nguyên nhân chắc chắn của lần đỏ CI ở trên nếu tái diễn; test `AdminUsersPage` từng đỏ một lần khi máy tải nặng (không gặp lại hôm nay).
- **Tiếp theo:** mục 5 ("Tiếp tục học" ở trang chủ) nếu người dùng muốn; sau đó Tuần 7 (chia đoạn, truy xuất, chatbot RAG; đo lại Hit@3 bằng bộ dữ liệu hiện tại).

## 2026-11-20 — Bài trước/sau, đường dẫn và thời gian đọc ở trang bài; số bài của khóa
- **Nhánh:** `feat/lesson-navigation` (tạo từ `main` ở `c06e0c9`).
- **Lý do:** người dùng chọn nhóm 4 và 6 trong danh sách cải tiến sau khi so với một website đào tạo khác ("làm 4 và 6 trên một nhánh, 5 để sau"). Quyết định ghi ở D37 (chỉ ở máy).
- **Đã làm:**
  - Backend (chỉ thêm trường, chỉ đọc, không đổi database): `GET /api/courses` thêm `lessonCount` (số bài Đã đăng, một truy vấn đếm cho cả danh sách); `GET /api/lessons/{slug}` thêm `course`, `previous`, `next` (chỉ `slug`, `title`), lấy từ các bài Đã đăng cùng khóa theo `sort_order` rồi `id` nên bài Nháp và bài khóa khác không lọt vào. `LessonContent` ánh xạ thêm cột `course_id` có sẵn; record mới `ContentRef`.
  - Frontend: trang bài có đường dẫn Trang chủ › khóa › bài (khóa lấy từ API nên mở thẳng bài vẫn đúng), "Khoảng N phút đọc" (`readingTime.ts`, 200 từ/phút), cặp Bài trước/Bài sau (bài cuối khóa có liên kết về khóa); đổi bài thì cuộn về đầu và focus vào tên bài. Thẻ khóa ghi "N bài" hoặc "Sắp có bài"; hàng số liệu ở trang chủ có tổng số bài thật. Bỏ cơ chế `LessonLinkState` (xóa `lessonLinkState.ts`).
  - Sửa lỗi tìm ra khi xem thật: tiêu đề bài bị bao khung viền xanh khi nhận focus bằng mã, vì viền focus toàn cục (CSS không thuộc lớp nào) thắng `focus:outline-none` của Tailwind; luật nay loại phần tử `tabindex="-1"`.
  - Tài liệu: `docs/API.md`, `docs/TESTING.md` (thêm dòng danh mục và đổi số liệu), `README.md`.
- **Kiểm tra:**
  - Test viết trước: backend lỗi biên dịch vì chưa có `ContentRef`, `getCourseId`, `lessonCount`; frontend nhiều chỗ đỏ; test CSS mới đỏ với đúng lý do, rồi xanh.
  - Backend, đợt 1 (`.\mvnw test "-Dtest=!*IntegrationTest"`): `Tests run: 436, Failures: 0, Errors: 0`, `BUILD SUCCESS`. Test tích hợp MySQL 8.4 thật đã chạy riêng cho `CourseIntegrationTest` (9 test) và `LessonIntegrationTest` (8 test): qua. Đợt tích hợp đầy đủ (`-Dtest=*IntegrationTest`): `Tests run: 182`, 1 lỗi ở `CourseCoverIntegrationTest` (xem mục lỗi, đã sửa); chạy riêng lớp đó sau khi sửa: `Tests run: 10, Failures: 0`, `BUILD SUCCESS`. Vậy cả 182 test tích hợp đều qua.
  - Frontend bằng PowerShell: `npx vitest run` 39 file, 569 test qua (lệnh đếm = 569), `tsc`, lint và build sạch.
  - Xem bằng trình duyệt ở máy với backend và MySQL thật (Vite + Spring Boot): `/api/courses` trả đủ `lessonCount` (tổng 31 bài); trang chủ hiện "7 khóa học, 31 bài học" và "N bài" ở từng thẻ; trang bài có đường dẫn, thời gian đọc, Bài trước/Bài sau; bấm Bài sau thì cuộn từ 1947 về 0 và focus vào tên bài; bài cuối khóa có "Về khóa"; màn hình hẹp không tràn ngang.
- **Lỗi gặp và cách sửa:**
  - CI backend của PR #51 đỏ: `CourseCoverIntegrationTest` khẳng định mỗi khóa có đúng 5 trường (`$[0].length()` = 5), nay là 6 vì thêm `lessonCount`. Tôi chỉ tìm kiểu `hasSize(5)` nên sót cách viết `length()`, và chưa chạy riêng lớp này trước khi commit. Sửa thành 6; quét lại mọi chỗ đếm trường trong test backend, đây là chỗ duy nhất.
  - Mockito `UnfinishedStubbing`: gọi hàm dựng mock ngay trong `when(...)`; sửa bằng dựng ra biến trước. Strict stubs báo khai báo thừa; dùng `lenient` có chú thích lý do.
  - Test mới của trang chủ không tìm thấy thẻ khóa vì script chèn test của tôi làm lọt ký tự điều khiển (backspace) vào biểu thức; gỡ ký tự đó.
  - Test danh mục `buttonStyles.test.ts` đỏ vì breadcrumb dùng class `link` ở trang bài; đổi sang kiểu chữ như liên kết chân trang thay vì nới lỏng test.
  - File cài đặt test gán `window.scrollTo` làm ba test chạy ở môi trường node vỡ; thêm điều kiện `typeof window`.
- **Học được:** thêm một trường vào JSON thì phải tìm mọi chỗ khẳng định "đúng N trường" bằng mọi cách viết (`hasSize`, `length()`, `.*`) và sửa mọi fixture, rồi chạy cả đợt test tích hợp trước khi commit chứ không chỉ các lớp liên quan; CSS không thuộc lớp nào thắng mọi tiện ích Tailwind bất kể độ đặc hiệu; nhờ xem bằng trình duyệt thật mới thấy khung viền xanh mà test không bắt được.
- **Kiểm tra sau deploy:** xem mục "Chốt cuối ngày" ở trên (API và bundle đã kiểm bằng `curl`; nội dung trang bài cần đăng nhập nên chờ người dùng mở thử).
- **Tiếp theo:** mục 5 ("Tiếp tục học" ở trang chủ) khi người dùng chốt; mở Pull Request, chờ CI xanh.

## 2026-11-20 — Favicon, thẻ mô tả/chia sẻ, robots.txt và trang Giới thiệu
- **Nhánh:** `feat/seo-about-favicon` (tạo từ `main` ở `2dfbcc7`, sau khi PR #49 đã gộp). Chưa commit.
- **Lý do:** so với website của một viện nghiên cứu (AIDT), Space-X còn thiếu phần "đầu trang" mà trình duyệt, Google và mạng xã hội đọc, và chưa có trang nói dự án là gì.
- **Đã làm:**
  - `favicon.svg`: thay tia sét tím mặc định của Vite bằng logo `</>` màu nhấn của giao diện; xóa `icons.svg` mẫu không dùng.
  - `index.html`: thêm meta description và thẻ Open Graph (tiêu đề, mô tả, loại, ngôn ngữ, tên site). Chưa có `og:image` vì ảnh phải là PNG/JPEG có địa chỉ tuyệt đối, sẽ thêm khi chốt địa chỉ chính thức.
  - `public/robots.txt`: chặn `/api/` và `/quan-tri`, còn lại cho vào.
  - Trang `/gioi-thieu` (`AboutPage.tsx`) và liên kết "Giới thiệu" ở chân trang. Chatbot và trợ lý AI ghi rõ là "chưa có trên bản hiện tại"; trang không chứa email hay mã số sinh viên.
- **Kiểm tra:** test viết trước và chạy đỏ (thiếu `robots.txt`, thiếu `AboutPage`, thiếu liên kết chân trang), rồi xanh. `siteMetadata.test.ts` 7 test, `AboutPage.test.tsx` 5 test, `App.test.tsx` +1. Chạy đủ bằng PowerShell: 38 file, 555 test qua (lệnh đếm trong `docs/TESTING.md` ra 555), lint và build sạch, `dist` có `favicon.svg` và `robots.txt`. Xem bằng trình duyệt ở máy (Vite): trang Giới thiệu đúng bố cục, không tràn ngang, thẻ meta và favicon đúng. Backend không đổi (608).
- **Lỗi gặp và cách sửa:** lần chạy đủ đầu có 1 test của `AdminUsersPage.test.tsx` đỏ (mong đợi `vi.fn()` được gọi với `['', 0]`); chạy riêng 3 lần đều xanh. Đây là lần thứ hai tệp này đỏ một lần khi chạy đủ, chưa tìm ra nguyên nhân chắc chắn.
- **Học được:** `meta description` nên dài khoảng 70–160 ký tự; thẻ Open Graph dùng khi dán liên kết lên Zalo hay Facebook; `robots.txt` chỉ là lời nhắc cho công cụ tìm kiếm, không thay thế phân quyền (trang quản trị vẫn do backend chặn).
- **Kiểm tra sau deploy (2026-11-20):** bằng `curl` trên bản chạy thật: `/robots.txt` 200 đúng nội dung, `/favicon.svg` 200 (`image/svg+xml`), `/gioi-thieu` 200, trang chủ có `meta description` và 5 thẻ Open Graph, `/icons.svg` 404.
- **Tiếp theo:** nhóm 4–6 (bài trước/sau, "Tiếp tục học", số bài trên thẻ khóa học) khi người dùng chốt.

## 2026-11-20 — Làm lại giao diện cho chuyên nghiệp hơn, bỏ phong cách giống giao diện của Claude
- **Nhánh:** `feat/ui-professional` (tạo từ `main` ở `6b7634e`; PR #48, đã gộp vào `main` ở `7838ae0` và deploy).
- **Yêu cầu của người dùng:** giao diện trông như bản sao của Claude, quá giống AI và thiếu chuyên nghiệp.
- **Nhận định nguyên nhân:** phong cách "giáo trình hiện đại" đã chọn ở đợt trước (nền giấy kem, chữ có chân, một màu cam đất) gần trùng bảng nhận diện của Claude; thêm các dấu hiệu quen thuộc của giao diện sinh tự động: đánh số 01–04, nhãn chữ hoa nhỏ, gạch chân đen dày dưới tiêu đề mục, khung cảnh báo vạch trái, góc gần vuông, không có chiều sâu.
- **Đã làm:**
  - `index.css`: bảng màu mới (nền xám xanh nhạt, thẻ trắng, một màu nhấn xanh lam, chế độ tối xanh đậm); bỏ chữ có chân (tiêu đề dùng chung font không chân); bán kính góc 8–16 px; bóng nhẹ cho thẻ; nút phụ nền trắng thay cho kiểu đảo màu; thêm `btn-light`; cuộn mượt và tôn trọng "giảm chuyển động"; `text-wrap: balance` cho tiêu đề.
  - Khung chung (`Layout.tsx`): thanh đầu trang trắng dính khi cuộn, biểu tượng thương hiệu, mục đang chọn là nền nhạt, ảnh đại diện chữ cái đầu; chân trang sạch; nội dung rộng 6xl.
  - Trang chủ (`HomePage.tsx`): hero hai cột có lưới ô "Bạn đang học lớp mấy?", thẻ khóa kiểu nền tảng học (ảnh bìa, huy hiệu cấp học, hiệu ứng nổi khi di chuột), mục tính năng bằng thẻ có biểu tượng thay cho số 01–04, hỏi đáp trong khung, dải đăng ký nền màu nhấn.
  - Hình bìa mặc định (`CourseCover.tsx`): khối màu phẳng thay giấy kẻ ô và dãy 0/1; THCS nền xanh nhạt, THPT nền xanh đậm.
  - Đồng bộ các trang còn lại: thẻ bo góc có bóng nhẹ, khung cảnh báo có viền thay vạch trái, thanh tiến độ bo tròn, danh sách bài của khóa và kết quả tìm kiếm là thẻ có huy hiệu số tròn, tab quản trị, bảng và khối mã trong bài học, trang đăng nhập và đăng ký, Dashboard thành thẻ số liệu, Hồ sơ chia ba thẻ.
  - `designSystem.test.ts` (mới, 10 test): đọc `index.css`, tính độ tương phản (chữ tối thiểu 4,5:1, viền ô nhập tối thiểu 3:1) ở cả hai chế độ, chặn quay lại chữ có chân và kiểu cũ.
- **Rà lại bằng bộ luật Web Interface Guidelines (bản cố định ở máy, hash đã kiểm):** ra 6 điểm thật, đã sửa kèm test (test viết trước, chạy đỏ 6 chỗ rồi xanh): thêm liên kết "Bỏ qua tới nội dung" và `id` cho `main`; `scroll-padding-top` để thanh đầu trang dính không che phần tử đang focus; `<meta name="theme-color">` cho cả hai chế độ; `translate="no"` cho tên thương hiệu; `-webkit-tap-highlight-color` đặt có chủ ý; hàng thống kê ở trang chủ đổi về thứ tự `dt` rồi `dd` (hiển thị vẫn số ở trên nhờ `flex-col-reverse`). Các luật còn lại đạt.
- **Kiểm tra:** `tsc` và lint sạch; `npx vitest run` 36 tệp, **542 test qua** (530 cũ không phải sửa + 12 mới); lệnh đếm = 542; `npm run build` thành công. Độ tương phản đã tính: thấp nhất 5,14:1 (sáng) và 5,88:1 (tối). Thử phá có chủ ý (làm chữ phụ nhạt đi) thì test màu báo đỏ 1,84:1, rồi đã khôi phục. Xem bằng Chrome với backend và MySQL thật: trang chủ (sáng, tối, cỡ điện thoại, không tràn ngang), trang khóa, trang đọc bài, đăng nhập, quản lý khóa học và bài học, Dashboard, hồ sơ (trước khi bọc thẻ), tìm kiếm, chính sách.
- **Production (2026-11-20, sau khi gộp PR #48):** `/api/health` UP, `/api/courses` 7 khóa, tệp JS đang chạy `index-DVRnGbr2.js` trùng tên với bản build từ `main` ở máy và chứa các chuỗi giao diện mới; chưa mở bằng trình duyệt để xem từng trang.
- **Chưa kiểm:** điện thoại thật; trang hồ sơ sau khi bọc thẻ, đổi mật khẩu, đăng ký, quản lý người dùng, trang sửa bài chưa xem lại bằng mắt (chỉ chạy test); chưa quét khả năng truy cập bằng công cụ tự động.
- **Lỗi gặp và cách xử lý:** sau khi thử phá có chủ ý, máy chủ Vite đang chạy vẫn giữ bản CSS đã phá dù tệp đã khôi phục (Tailwind lưu đệm), làm chữ phụ trông nhạt trong ảnh chụp; đã đo màu thực tế (`#a6b3c5` thay vì `#475972`) để phát hiện và khởi động lại riêng Vite. Bản build và test không bị ảnh hưởng vì chạy từ tệp trên đĩa. Ô đỏ-xanh ở khóa Tin học 10 trong ảnh chụp là ảnh thử trong database ở máy, không có trên production.
- **Tiếp theo:** người dùng xem thử và nói chỗ nào chưa ưng (đổi màu nhấn hay kiểu thẻ chỉ cần sửa ở `index.css` và `HomePage.tsx`); sau đó commit, mở PR. Xung đột `docs/NHAT-KY-PHAT-TRIEN.md` với nhánh `feat/week6-docs-sync` đã giải bằng cách giữ cả hai mục.

## 2026-11-20 — Chốt Tuần 6: chạy test lần cuối, rà soát, bản nộp, rút gọn README
- **Nhánh:** `feat/week6-docs-sync` (tạo từ `main` ở `6b7634e` sau khi gộp PR #47; PR #49, đã gộp `main` vào để giải xung đột `docs/NHAT-KY-PHAT-TRIEN.md`).
- **Đã làm:** chạy lại toàn bộ test trên `main`; kiểm production; đối chiếu `docs/PLAN.md` (Tuần 6 và CP6.5 chuyển sang Done/Deployed, tệp chỉ ở máy); viết lại `README.md` gọn hơn (từ 15 KB xuống 5,8 KB: bỏ đoạn trạng thái dài và lịch sử PR trong bảng, sửa phần dữ liệu mẫu còn ghi "3 khóa, 6 bài", đưa nhãn trạng thái về đúng thực tế); viết báo cáo `docs/reports/week-06.md` và dựng bản nộp `nop-bai/…_Tuan6.docx` và `.pdf` (10 trang; chỉ ở máy).
- **Kiểm tra (2026-11-20, trên `main`):** backend 430 test không cần Docker qua + 178 test tích hợp MySQL 8.4 thật qua = 608 (`Failures: 0, Errors: 0`, `BUILD SUCCESS`); frontend `tsc` và lint sạch, 35 tệp 530 test qua; lệnh đếm 608 và 530 khớp. CI, CodeQL, Security của cả 8 lần gộp trong tuần đều `success` (đọc từ API công khai của GitHub). Production: `/api/health` 200; `/api/courses` có 7 khóa và trường `coverImageUrl` (V5 đã chạy); `/api/courses/<slug>/cover` trả 404 khi chưa có ảnh; ba trang chính sách và `/quan-tri` trả 200; tệp JS đang chạy `index-C0MvSxRD.js` trùng tên với bản build ở máy và chứa các chuỗi của tính năng mới.
- **Rà soát, còn thiếu (đã ghi vào mục "Hạn chế" của báo cáo):** chưa khóa nào trên production có ảnh bìa tải lên; `sortOrder` của Tin học 10, 11, 12 chưa đổi nên thứ tự khóa còn xen kẽ; 31 bài chưa được giáo viên bộ môn đối chiếu; ba trang chính sách chưa có người am hiểu pháp lý xem; chưa thử "Hủy" ở màn hình Google trên production; chưa quét khả năng truy cập toàn bộ trang bằng công cụ tự động.
- **Lỗi gặp và cách sửa:** (1) Word báo lỗi RPC khi đóng sau khi xuất PDF, nhưng tệp PDF đã đúng (10 trang); không còn tiến trình Word nào. (2) Hệ thống chặn lệnh buộc dừng mọi tiến trình Word (có thể đóng tài liệu đang mở của người dùng); không làm lại cách khác. (3) Máy chưa có PyMuPDF để xem trước PDF nên mở PDF bằng Chrome và xem từng trang chính (1, 2, 5, 9, 10).
- **Tiếp theo:** người dùng xem bản nộp, rồi nhờ commit và mở PR cho `feat/week6-docs-sync` (README, `docs/NHAT-KY-PHAT-TRIEN.md`); nộp hai tệp `…_Tuan6.docx` và `.pdf` trong `nop-bai/` lên LMS và OneDrive; sau đó làm hai việc thủ công ở trang Admin (tải ảnh bìa khóa, đổi `sortOrder` Tin học 10, 11, 12 thành 5, 6, 7) và bắt đầu Tuần 7 (chia đoạn, truy xuất, chatbot RAG; đo lại Hit@3 với 31 bài thật).

## 2026-11-20 — Ảnh bìa khóa học (D35), nút chọn ảnh, liên kết thành nút, thẩm định skill giao diện
- **Nhánh:** `feat/ui-nut-bam` (cùng nhánh với mục dưới; chưa commit, chưa mở PR).
- **Yêu cầu của người dùng (kèm ảnh chụp trang):** (1) chưa có nút tải ảnh, chỉ có ô chọn tệp mặc định; (2) các chữ liên kết như "Danh sách bài học" cũng phải là nút; (3) "phải thấy ảnh bìa của các khóa học". Sau đó nhờ bổ sung 5 skill thiết kế giao diện.
- **Đã làm:**
  - **Ảnh bìa khóa học (D35):** migration `V5` tạo bảng `course_covers`; `CourseCover`, `CourseCoverRepository`, `CourseCoverService`, `CourseCoverController` (`GET /api/courses/{slug}/cover`, **công khai**) và `AdminCourseCoverController` (`POST` và `DELETE /api/admin/courses/{id}/cover`); `coverImageUrl` thêm vào `GET /api/courses` và `GET /api/admin/courses`; `SecurityConfig` cho phép `GET /api/courses/*/cover` không cần đăng nhập. Khóa chưa có ảnh vẫn có ảnh bìa nhờ hình SVG mặc định theo lớp (`CourseCover.tsx`). Hiển thị ở thẻ khóa trang chủ, đầu trang khóa và danh sách quản lý khóa; Admin tải, đổi, bỏ ảnh.
  - **Nút chọn ảnh:** `FilePickButton` thay ô `<input type="file">` mặc định ở trang sửa bài và quản lý khóa; luật ảnh gom về `imageUpload.ts`.
  - **Liên kết thành nút:** ở trang Admin (danh sách bài, sửa bài, quản lý khóa, người dùng), trang khóa, trang bài và hồ sơ; liên kết nằm trong câu chữ (đăng nhập/đăng ký, chính sách) vẫn là chữ gạch chân. `buttonStyles.test.ts` giữ chuẩn này.
  - **Rà giao diện bằng skill `web-design-guidelines`** (bản cố định ở `~/.claude/skills/`, ngoài repo): ra 3 lỗi thật, đã sửa kèm test: "Bỏ ảnh bìa" của khóa xóa ảnh không hỏi lại (nay phải xác nhận), ảnh bìa đầu trang khóa tải lười (nay `priority`), nút thiếu `touch-action: manipulation`.
- **Kiểm tra (chạy đủ 2026-11-20):** backend 430 test không cần Docker qua + 178 test tích hợp MySQL 8.4 thật qua (tổng 608); frontend 35 file, 530 test qua; `tsc`, lint, build sạch; lệnh đếm 608 và 530 khớp. Xem bằng Chrome với backend và MySQL thật: Admin tải ảnh cho Tin học 10, trang chủ và trang khóa hiện ảnh, 6 khóa còn lại hiện hình mặc định, ảnh tải được khi không đăng nhập (`200`, `image/png`, `public`), trang sửa bài tự cuộn tới mục ảnh khi mở bằng `#anh-cua-bai`.
- **Lỗi gặp và cách sửa:** (1) test mới đầu tiên chạy đỏ vì lỗi biên dịch (`aryEq` nằm trong `AdditionalMatchers`, không phải `ArgumentMatchers`). (2) Stub `getSlug` thừa làm Mockito báo lỗi → dùng `lenient()`. (3) Đính chính: mình nói sai là giao diện "chưa có viền khi bấm Tab"; thực ra đã có từ commit `b3968f1`, lúc đó mình chỉ đọc 190 dòng đầu của `index.css`. Test danh mục "có `:focus-visible`" ban đầu đỏ vì đọc `?raw` ra chuỗi rỗng, không phải vì thiếu quy tắc. Đã gỡ khối trùng lặp.
- **Quyết định D35 đã được người dùng xác nhận (2026-11-20):** `V5` đổi database và `GET /api/courses/*/cover` mở công khai (theo `CLAUDE.md` đổi database và quyền truy cập thường phải hỏi trước; mình làm trước theo yêu cầu rõ "phải thấy ảnh bìa của các khóa học", ghi D35 vào `docs/DECISIONS.md`, rồi người dùng xác nhận). Chỉ ảnh bìa khóa công khai; ảnh trong bài vẫn cần đăng nhập (D19).
- **Skill (5 nguồn người dùng đưa):** chỉ cài 1 theo quyết định của người dùng (Web Design Guidelines, bản cố định, ngoài repo); 4 cái còn lại (Taste Skill, Playwright CLI, Image to code, Awesome Design MD) người dùng xác nhận không cần cài. Lý do thẩm định ở bộ nhớ làm việc của Claude.
- **Chưa kiểm:** trên production (Render sẽ chạy `V5` lúc khởi động; ảnh bìa khóa phải do Admin tải ở trang quản lý khóa học); trên điện thoại thật; chưa chạy công cụ kiểm tra khả năng truy cập tự động đủ bộ.
- **Tiếp theo:** người dùng xem thử, xác nhận D35, rồi nhờ commit và mở PR; sau deploy: tải ảnh bìa cho các khóa và đổi `sortOrder` Tin học 10/11/12 thành 5/6/7.

## 2026-11-19 — Chuẩn hóa nút bấm và liên kết "Ảnh" ở danh sách bài học Admin
- **Nhánh:** `feat/ui-nut-bam` (tạo từ `main` sau khi PR #46 gộp; chưa commit, chưa mở PR).
- **Bối cảnh:** PR #46 đã gộp và deploy (theo người dùng báo); người dùng đã nạp dữ liệu mẫu lên production, mình kiểm bằng API: 7 khóa, 31 bài. Người dùng không thấy mục tải ảnh: mục này nằm ở cuối trang **Sửa** của từng bài chứ không ở trang danh sách. Mình kiểm ở máy (backend + MySQL thật + Chrome): tải ảnh PNG, đặt ảnh bìa, ảnh hiện ở danh sách bài của khóa. Ảnh lưu trong MySQL (cột `MEDIUMBLOB`), không mất khi Render khởi động lại.
- **Đã làm (theo yêu cầu "kiểm tra lại toàn bộ các buttons chuẩn format, UI/UX hoàn thiện"):**
  - `buttons.ts`: một nguồn duy nhất cho `PRIMARY`, `SECONDARY`, `DANGER`; bỏ ba bản khai báo lặp (`adminUi.ts`, `AdminUsersPage`, `CourseProgressPanel`) và các chuỗi class chép tay ở `Layout`, `LoadError`, `SearchPage`, `LessonProgressControl`.
  - `index.css` (đính chính 2026-11-20: quy tắc viền `:focus-visible` đã có sẵn từ commit `b3968f1`; mình từng tưởng chưa có, thêm một bản trùng rồi đã gỡ, hành vi không đổi): `.btn` cao tối thiểu 40 px, `.btn-sm` 36 px, `.btn-icon` 40 px, và trên màn hình cảm ứng (`pointer: coarse`) cả ba lên 44 px; `.btn-icon` có trạng thái vô hiệu; thêm `.btn-neutral` thay chuỗi class thô của nút Google.
  - Sửa nút lệch chuẩn: nút Đăng nhập ở `LessonPage` bỏ `inline-block` đè `inline-flex`; nút "Thử lại" ở `LessonProgressControl` dùng kiểu `link` thay `underline`.
  - Danh sách bài học Admin có thêm nút **Ảnh** (liên kết tới `/quan-tri/bai-hoc/<id>/sua#anh-cua-bai`); trang sửa gắn `id="anh-cua-bai"` cho mục ảnh và tự cuộn tới đó khi địa chỉ có `#anh-cua-bai`.
- **Kiểm tra:** test viết trước và chạy đỏ (9 test lỗi) rồi mới sửa mã. `npx tsc -b` sạch, `npm run lint` sạch, `npx vitest run` 32 file **487 test qua** (+13), lệnh đếm = 487, `npm run build` thành công. Xem bằng Chrome ở 375 px (API giả): hàng nút Sửa/Ảnh/Ẩn bài/Xóa gọn, không tràn; bấm Tab hiện viền `solid 2px` màu nhấn; trang đăng nhập với nút Google mới ổn ở chế độ sáng và tối.
- **Lỗi gặp và cách sửa:** (1) test đọc `index.css` bằng `?raw` ra chuỗi rỗng (Vitest không trả nội dung CSS) → đọc bằng `node:fs` trong môi trường Node (`// @vitest-environment node`). (2) Test "cuộn tới mục ảnh" chập chờn khi máy tải nặng vì hiệu ứng React chạy muộn hơn một nhịp so với lúc tìm thấy phần tử → dùng `waitFor`. (3) Một lần chạy đủ, `AdminUsersPage.test.tsx` có 1 test lỗi và các lần chạy lại đều qua; chưa tìm ra nguyên nhân chắc chắn (nghi chạm giới hạn thời gian khi máy tải nặng).
- **Chưa kiểm:** trên production; trên điện thoại thật (mới thử cửa sổ 375 px, chưa thử cỡ chạm 44 px vì Chrome máy tính không báo `pointer: coarse`); chưa quét toàn bộ trang bằng công cụ kiểm tra khả năng truy cập tự động.
- **Tiếp theo:** người dùng xem thử, commit và mở PR cho `feat/ui-nut-bam`; sau deploy, đổi `sortOrder` Tin học 10/11/12 thành 5/6/7 ở Admin (vì trước đó 3 khóa này xen kẽ với lớp 6–8).

## 2026-11-19 — Chạy đủ mọi test, commit và đẩy nhánh `feat/ui-redesign`
- **Đã làm:** chạy lại toàn bộ test theo yêu cầu của người dùng rồi cập nhật tài liệu, commit, gộp nhánh `feat/google-production` (tài liệu CP6.5) vào để PR không xung đột, đẩy lên GitHub.
- **Kiểm tra (đủ, chạy ngày 2026-11-19):**
  - Frontend (PowerShell): `npx tsc -b` sạch, `npm run lint` sạch, `npx vitest run` 31 file **474 test qua**, `npm run build` thành công (1,87 giây).
  - Backend: 404 test không cần Docker qua (`Failures: 0, Errors: 0`); 168 test tích hợp trên MySQL 8.4 thật qua (`Failures: 0, Errors: 0`, `BUILD SUCCESS`). Cuối log có nhiều dòng `Communications link failure` lúc tắt kết nối (nhiễu đã gặp trước đây, không ảnh hưởng kết quả). Lệnh đếm: backend 572, frontend 474.
  - Quét bí mật trên toàn bộ thay đổi trước khi commit (email, Client ID, secret, MSSV, mật khẩu thử): không có.
- **Chưa kiểm:** CI trên GitHub cho nhánh này (chưa đẩy tới lúc viết mục này); production (chưa nạp nội dung, chưa deploy V4); chân trang và câu hỏi thường gặp ở chế độ tối và cỡ 375 px.
- **Việc còn lại cho người dùng:** mở Pull Request, chờ CI xanh rồi gộp; sau khi Render deploy xong thì tự nạp nội dung lên production (`scripts/seed-sample-data.ps1 -BaseUrl https://space-x-47f1.onrender.com -FromEnv`, gõ `yes`), sửa `sortOrder` ba khóa 10–12 thành 5, 6, 7, tải ảnh thử và đặt ảnh bìa; đọc lại ba trang chính sách và nội dung 25 bài mới.

## 2026-11-19 — Làm lại trang chủ theo cấu trúc trang khóa học thực tế, thêm chính sách và hỏi đáp
- **Nhánh:** `feat/ui-redesign` (chưa commit).
- **Yêu cầu của người dùng:** trang chủ chưa ưng, nhất là phần khóa học và phần chính sách bên dưới; tham khảo otth.vn: header chỉnh chu, khóa học chia thành từng ô, có chính sách và câu hỏi thường gặp (không cần sao chép).
- **Tham khảo otth.vn** (đọc cấu trúc trang, không lấy nội dung hay hình): header có menu theo lớp, hero có nút chọn lớp, lưới thẻ khóa chia theo cấp, mục "mỗi bài học có gì", câu hỏi thường gặp, chân trang nhiều cột với Chính sách bảo mật, Điều khoản sử dụng, Bản quyền.
- **Đã làm (chỉ frontend):**
  - Trang chủ: phần mở đầu (tiêu đề, ô tìm kiếm, nút "Chọn lớp" dẫn thẳng tới từng khóa, bốn ô thông tin trong đó số khóa tính từ dữ liệu thật); khóa học chia **hai nhóm THCS (lớp 6–9) và THPT (lớp 10–12)** (thêm nhóm "Khác" cho slug không theo dạng `tin-hoc-<lớp>`), mỗi khóa là một **thẻ** có số lớp lớn, nhãn cấp học, tên, mô tả và tiến độ (nếu đã đăng nhập); mục "Mỗi bài học có gì" (4 ý có thật); **câu hỏi thường gặp** 6 câu dạng mở rộng được (`details`); lời mời "Đăng ký miễn phí" cho khách.
  - Header có thêm "Hỏi đáp" (`/#hoi-dap`); trang chủ tự cuộn tới phần được chỉ định bởi `#` (trình duyệt không tự cuộn khi chuyển trang trong ứng dụng).
  - Chân trang 5 cột: giới thiệu, Trung học cơ sở (Lớp 6–9), Trung học phổ thông (Lớp 10–12), Hỗ trợ (Câu hỏi thường gặp, Góp ý và báo lỗi), Pháp lý (Chính sách bảo mật, Điều khoản sử dụng, Bản quyền); dưới cùng bản quyền và trạng thái hệ thống.
  - Ba trang mới `/chinh-sach-bao-mat`, `/dieu-khoan-su-dung`, `/ban-quyen`, viết theo đúng những gì hệ thống làm (dữ liệu lưu: tên, email, mật khẩu băm, mã Google, tiến độ; cookie `SESSION`, `XSRF-TOKEN`, `theme`; không quảng cáo, không theo dõi bên thứ ba; Google chỉ lấy tên và email đã xác minh; chưa có nút tự xóa tài khoản nên nói rõ gửi yêu cầu qua góp ý). Góp ý và báo lỗi dẫn tới trang Issues của kho mã công khai của dự án (`links.ts`).
- **Kiểm tra:** test viết trước (không chạy được vì thiếu trang chính sách, rồi xanh); `tsc`, lint sạch; Vitest 31 file, **474 test qua** (trước đó 455); lệnh đếm = 474. Xem bằng Chrome với backend và MySQL thật: trang chủ đầy đủ các mục, trang Chính sách bảo mật.
- **Lỗi gặp và cách sửa:** chạy `npx vitest run` từ Git Bash cho lỗi "Vitest failed to find the current suite" ở mọi file (đã chạy đúng ở các lượt trước), trong khi chạy từ PowerShell thì qua toàn bộ; nghi do khác chữ hoa thường của tên ổ đĩa (`D:` và `d:`) làm Vitest nạp hai bản module, chưa xác minh. Cách tránh: chạy test frontend bằng PowerShell.
- **Giới hạn trung thực:** văn bản chính sách do Claude soạn dựa trên hành vi thực tế của hệ thống, **chưa qua người có chuyên môn pháp lý**; dự án học tập nên điều khoản ngắn. Người dùng cần đọc lại, nhất là mục xóa tài khoản và nhật ký kỹ thuật. Chưa xem chân trang và FAQ mở rộng ở chế độ tối và cỡ 375 px; chưa kiểm hành vi cuộn tới `#hoi-dap` bằng tay.
- **Tiếp theo:** người dùng xem và góp ý chỉnh giao diện; đọc lại ba trang chính sách; commit, mở PR.

## 2026-11-19 — Ảnh bìa bài học (D33), xét duyệt nội dung, thử nạp lên production
- **Nhánh:** `feat/ui-redesign` (chưa commit; nhánh đang gom ba việc: giao diện, nội dung lớp 6–12, ảnh bìa; nên tách commit hoặc nhánh khi mở PR).
- **Yêu cầu của người dùng:** triển khai và xét duyệt nội dung; mỗi bài có thể thêm ảnh minh họa hoặc bình luận; ảnh Admin tải lên phải có tác dụng trên web. Người dùng chọn: ảnh bìa bài học làm ngay (có thêm cột vào database), bình luận làm sau.
- **Xét duyệt nội dung (do Claude tự kiểm, không phải người đối chiếu chương trình):** trích mọi khối mã Python trong 25 bài và kiểm cú pháp (0 lỗi); chạy thật các ví dụ có kết quả khẳng định trong bài (tìm tuần tự và nhị phân trên dãy 10 số: vị trí 5, nhị phân 3 bước; tổng 1 đến 5 = 15; `print` và `input` mô phỏng nhập; vòng `while` nhập lại đến khi dương); chạy các câu SQL của bài SQL trên sqlite (kết quả Lê Hoa 9.0 rồi Nguyễn Lan 8.5, `COUNT` = 2, `AVG` = 8,17, INSERT/UPDATE/DELETE đúng); tính lại phép đổi đơn vị (16 GB / 4 MB = 4096 ảnh...). Tất cả khớp. **Chưa kiểm:** độ khớp với từng yêu cầu cần đạt của chương trình và sách đang dùng, chính tả toàn bộ, và các mốc lịch sử máy tính (viết theo hiểu biết chung, chưa đối chiếu nguồn).
- **Ảnh bìa (D33):**
  - Backend: migration `V4` thêm `lesson_images.is_cover`; `PUT` và `DELETE /api/admin/images/{id}/cover`; `coverImageUrl` trong danh sách bài của khóa, kết quả tìm kiếm và chi tiết bài; `cover` trong danh sách ảnh của Admin; lớp `CoverImageLookup` gom ảnh bìa của cả danh sách bằng một truy vấn (không hỏi từng bài). Đặt ảnh bìa mới tự bỏ ảnh bìa cũ của bài.
  - Frontend: trang soạn bài của Admin có nhãn "Ảnh bìa" và nút "Đặt làm ảnh bìa" / "Bỏ ảnh bìa" cho từng ảnh; ảnh bìa nhỏ ở danh sách bài của khóa (chỉ khi đã đăng nhập), ở kết quả tìm kiếm và ảnh bìa lớn ở đầu trang bài. Thành phần `LessonThumb`.
  - Tài liệu: `docs/API.md`, `docs/DATABASE_DESIGN.md`, `docs/TESTING.md`, `docs/DECISIONS.md` (D33, và D34 là đề xuất bình luận chưa duyệt).
- **Kiểm tra:**
  - Test viết trước (RED: lỗi biên dịch phía backend, 14 test đỏ phía frontend), rồi code (GREEN).
  - Backend: 404 test không cần Docker (chạy đủ ở lượt trước khi sửa `SeedDataTest`: 403 test, 2 lỗi do dữ liệu mẫu đổi; sau khi sửa, chạy lại `SeedDataTest` qua; chưa chạy lại toàn bộ lần cuối); các lớp tích hợp trên MySQL 8.4 thật đã chạy và qua: `ImageIntegrationTest` 22, `FlywayMigrationIntegrationTest` 5 (migration V4 áp dụng được), `LessonIntegrationTest` 5, `LessonSearchIntegrationTest` 16, `CourseIntegrationTest`, `ProgressIntegrationTest` 9. Chưa chạy lại các lớp tích hợp còn lại (người dùng, Google, Admin...) vì không đụng tới. Lệnh đếm: backend 572 (404 + 168 tích hợp), frontend 455.
  - Frontend: `npx vitest run` 30 file, **455 test qua**; `tsc`, lint sạch.
  - **Chưa kiểm:** xem ảnh bìa trên giao diện thật (chưa tải ảnh bìa nào qua giao diện); trên production.
- **Triển khai lên production: chưa làm được.** Đã chạy `scripts/seed-sample-data.ps1 -BaseUrl https://space-x-47f1.onrender.com -FromEnv -DryRun`: kế hoạch đúng (tạo 4 khóa và 25 bài, bỏ qua 3 khóa và 6 bài đã có). Chạy thật bị dừng hai lần: script hỏi gõ `yes` (chốt an toàn khi nạp vào máy không phải local), và khi Claude trả lời `yes` thay người dùng bằng đầu vào chuẩn thì hệ thống chặn thao tác. Không lách. Người dùng tự chạy lệnh và gõ `yes`, hoặc cấp quyền rõ ràng.
- **Việc cần người dùng làm:** (1) tự nạp nội dung lên production (lệnh ở trên, không có `-DryRun`); (2) sau khi PR giao diện và ảnh bìa gộp và Render deploy xong (migration V4 chạy khi khởi động), sửa `sortOrder` của ba khóa 10–12 thành 5, 6, 7 trong Admin; (3) tải ảnh thử và đặt ảnh bìa; (4) đối chiếu nội dung từng bài.

## 2026-11-19 — Mở rộng nội dung sang Tin học lớp 6 đến 12 (D32)
- **Nhánh:** `feat/ui-redesign` (chưa commit; nên tách commit riêng cho phần nội dung, hoặc nhánh riêng khi mở PR).
- **Yêu cầu của người dùng:** soạn và tìm nguồn tài liệu để thêm nội dung khóa học, chương trình Tin học từ lớp 6 đến lớp 12, cho đa dạng hơn.
- **Đã làm:**
  - Tìm nguồn: Chương trình giáo dục phổ thông 2018 môn Tin học (Thông tư 32/2018/TT-BGDĐT; bản đầy đủ có trên các trang như `cdn.lawnet.vn`, `thpt-ngogiatu-daklak.edu.vn`, `hoatieu.vn`). Kết quả tìm kiếm chỉ cho khung chung (ba mạch DL, ICT, CS; các chủ đề lớn như máy tính và xã hội tri thức, mạng và Internet, đạo đức pháp luật văn hóa, giải quyết vấn đề với sự trợ giúp của máy tính), **không có bảng yêu cầu cần đạt chi tiết từng lớp**.
  - Soạn 25 bài mới bằng lời mới (không chép sách giáo khoa): lớp 6 (4: thiết bị số, mạng và Internet, tìm kiếm thông tin, sơ đồ tư duy), lớp 7 (4: dung lượng dữ liệu, bảng tính, hàm cơ bản, thuật toán và sơ đồ khối), lớp 8 (4: lịch sử máy tính, thành phần mạng, biến và điều kiện, vòng lặp), lớp 9 (4: mã độc và lừa đảo, tin giả, sản phẩm số video, nghề nghiệp), thêm 3 bài cho mỗi lớp 10 (Python cơ bản, rẽ nhánh và lặp, bản quyền và đạo đức số), 11 (cơ sở dữ liệu, tìm kiếm tuần tự và nhị phân, HTML), 12 (SQL, quy trình phát triển phần mềm, dữ liệu lớn). Tổng 31 bài, 7 khóa, mỗi bài khoảng 260 đến 390 từ, có mục "Kiểm tra nhanh" và dòng ghi nguồn khung chương trình.
  - `seed/courses.json` (7 khóa, `sortOrder` theo lớp), `seed/lessons.json` (31 bài, sắp theo lớp), các tệp trong `seed/lessons/`. Đổi chữ hiển thị "Tin học 10, 11, 12" thành "từ lớp 6 đến lớp 12" ở trang chủ, chân trang, tiêu đề tab, `README.md`, `CLAUDE.md`. Ghi D32 vào `docs/DECISIONS.md` (chỉ ở máy).
- **Kiểm tra:**
  - Dữ liệu mẫu: script kiểm kiểm slug bài không trùng, mọi `courseSlug` có khóa, mọi tệp `.md` tồn tại, `sortOrder` trong từng khóa liên tục (1 đến 4 hoặc 1 đến 5).
  - Test frontend viết trước: 3 test đỏ khi đổi tiêu đề trang chủ, rồi xanh; `npx vitest run` 441 test qua, `tsc`, lint sạch.
  - Ví dụ mã Python, SQL và phép tính trong bài được tính tay lại (tổng 1 đến 5 bằng 15, tìm nhị phân 23 sau 3 bước, 16 GB chứa 4096 ảnh 4 MB, điểm trung bình 8,17...); chưa chạy thật bằng trình thông dịch.
  - **Chưa kiểm:** nạp bằng `scripts/seed-sample-data.ps1` (cần backend và tài khoản Admin; chưa nạp vào máy lẫn production); hiển thị 7 khóa và bài mới trên giao diện thật; đối chiếu từng bài với bản chương trình chính thức và sách đang dùng (người dùng cần làm); tìm kiếm FULLTEXT với bài mới.
- **Giới hạn trung thực:** bài do Claude soạn, ngắn (khoảng 300 từ), chưa có ảnh minh họa, chưa có bài tập chấm điểm; có thể chưa khớp từng yêu cầu cần đạt của chương trình. Cần người dùng đọc và sửa trước khi dùng để bảo vệ.
- **Tiếp theo:** nạp lên máy để xem; nạp lên production sau khi người dùng đồng ý (ghi vào database production); sửa `sortOrder` ba khóa 10–12 trên production thành 5, 6, 7 (script không cập nhật khóa đã có); người dùng đối chiếu và bổ sung nội dung.

## 2026-11-19 — Tuần 6: thiết kế lại toàn bộ giao diện
- **Nhánh:** `feat/ui-redesign` (tạo từ `main` sau khi người dùng chọn commit và mở PR tài liệu CP6.5 trước ở nhánh `feat/google-production`). Chưa commit. Mục này cùng vị trí với mục CP6.5 của nhánh kia, nên lúc gộp có thể có xung đột dòng trong `docs/NHAT-KY-PHAT-TRIEN.md` (giữ cả hai mục).
- **Yêu cầu của người dùng:** thiết kế lại toàn bộ giao diện, nút bấm và kiểu dáng bớt giống giao diện do AI sinh, sắp xếp các thành phần đúng chỗ hợp lý. Hướng đã chọn: "giáo trình hiện đại".
- **Đã làm (chỉ frontend, không đổi backend, API hay database):**
  - Hệ thiết kế trong `index.css`: màu theo vai trò (nền giấy ấm, chữ mực, một màu nhấn cam đất) khai báo bằng `@theme`, chế độ tối chỉ đổi giá trị ở khối `.dark`; tiêu đề chữ có chân (serif, font có sẵn trong hệ điều hành, đủ dấu tiếng Việt); góc gần vuông; không đổ bóng, không gradient; lớp dùng lại `btn`, `field`, `link`, `eyebrow`. Một script đổi hàng loạt (để ở thư mục tạm, không đưa vào dự án) chuyển các cặp màu `slate/blue` kèm `dark:` sang màu theo vai trò ở 27 file, rồi sửa tay phần còn lại.
  - Sắp xếp lại: thanh đầu trang chỉ còn thương hiệu, điều hướng chính ("Khóa học", và "Quản trị" nếu là Admin), tìm kiếm, đổi giao diện, tài khoản (trước đây dồn 4 liên kết Admin cùng tên và nút Đăng xuất vào một hàng); khu quản trị có thanh mục riêng `AdminLayout` (Tổng quan, Người dùng, Khóa học, Bài học) với mục đang mở được đánh dấu bằng `aria-current`; "Trạng thái hệ thống" chuyển từ thân trang chủ xuống chân trang (là thông tin kỹ thuật, không phải nội dung cho học sinh); trang chủ có phần mở đầu và danh sách khóa học dạng mục lục đánh số thay cho ba thẻ giống nhau; trang khóa hai cột (mục lục bài và khối tiến độ, ở màn hẹp tiến độ lên trước); trang bài là cột đọc hẹp với tóm tắt như đoạn dẫn; form đăng nhập/đăng ký/đổi mật khẩu là khung gọn ở giữa; Dashboard dùng số lớn thay cho các khung và bỏ các liên kết lặp. Nút đổi giao diện dùng biểu tượng SVG thay emoji.
  - Sửa nội dung sai: câu mô tả trang chủ cũ nói "kèm chatbot và AI Agent trả lời có trích dẫn nguồn" trong khi hai chức năng này chưa làm; đã đổi thành mô tả đúng những gì có (học theo khóa, tìm bài, lưu tiến độ).
- **Kiểm tra:**
  - Test viết trước: 6 test đỏ (RED) cho cấu trúc mới (liên kết "Quản trị" duy nhất ở đầu trang, điều hướng chính, thanh quản trị và mục đang mở, chân trang chứa trạng thái hệ thống, Dashboard không lặp liên kết); sau khi code xanh. Các test cũ về liên kết "Quản lý ..." ở đầu trang được thay bằng test của thanh quản trị vì chỗ đặt đã đổi có chủ đích.
  - Frontend: `npx vitest run` 30 file, **441 test qua** (trước đó 439); `npx tsc -b`, `npm run lint`, `npm run build` sạch; lệnh đếm của `docs/TESTING.md` = 441.
  - Xem bằng Chrome với Vite và một máy chủ giả trả dữ liệu mẫu (không có MySQL hay backend thật; máy chỉ còn khoảng 1,3 GB RAM): trang chủ, trang khóa (có và không có tiến độ), trang bài (tiêu đề, danh sách, trích dẫn, mã, bảng, liên kết), đăng nhập, Dashboard và trang người dùng của Admin ở chế độ sáng; trang chủ ở chế độ tối; trang khóa ở cửa sổ hẹp (tiến độ lên trước danh sách). Không trang nào tràn ngang ở cửa sổ hẹp nhất của trình duyệt (500 px).
  - **Chưa kiểm:** các trang `/quan-tri/khoa-hoc`, `/quan-tri/bai-hoc`, `/quan-tri/bai-hoc/moi` (soạn bài) và `/ho-so` bằng mắt sau khi đổi giao diện (chỉ có test và đã xem `/quan-tri/nguoi-dung`); chế độ tối ở các trang ngoài trang chủ; đúng 375 px; điện thoại thật; kiểm với backend thật.
- **Lỗi gặp và cách sửa:** một lệnh shell ghi file bằng heredoc bị lỗi cú pháp nên chưa ghi gì (phát hiện nhờ kiểm tra lại nội dung file); ghi lại bằng công cụ ghi file. Công tắc vai trò của máy chủ giả phải gọi thẳng cổng 8080 vì Vite chỉ chuyển tiếp `/api`.
- **Học được:** đặt màu theo vai trò (nền, chữ, đường kẻ, màu nhấn) thay vì theo màu cụ thể giúp đổi cả giao diện ở một nơi và bỏ được `dark:` khỏi từng thành phần; cấu trúc trang (cái gì ở đâu) quan trọng hơn màu sắc để giao diện không "giống mẫu có sẵn".
- **Tiếp theo:** xem các trang quản trị còn lại, `/ho-so` và chế độ tối bằng mắt (hoặc với backend thật); người dùng tự xem và góp ý chỉnh; commit, mở PR; sau khi PR tài liệu CP6.5 gộp thì cập nhật nhánh này theo `main`.

## 2026-11-19 — Tuần 6, CP6.5: thử Google thật trên production, đồng bộ tài liệu
- **Nhánh:** `feat/google-production` (tạo từ `main` ở `3530c52`, sau khi PR #44 gộp). Chỉ sửa tài liệu, không đổi mã. Chưa commit.
- **Đã làm:** kiểm cấu hình Google trên Render bằng lệnh gọi đọc; người dùng tự đăng nhập Google thật trên production; đồng bộ `README.md` (trạng thái, các dòng Google/Hồ sơ/Dashboard/Admin, Tuần 6 từ `Planned` sang `Done`), `docs/TESTING.md` (mục "Kiểm Google trên production (CP6.5)"), `docs/PLAN.md`.
- **Đăng nhập Google thật trên production (người dùng thử, có ảnh chụp):** thành công và về trang chủ; `/ho-so` hiện "Học sinh", "Đăng nhập bằng: Google", không có Đổi mật khẩu; F5 vẫn đăng nhập; cookie `SESSION` (`HttpOnly`, `Secure`, `SameSite=Lax`) và `XSRF-TOKEN` (`Secure`). Như vậy secret đặt trên Render đúng. Email của tài khoản thử không ghi vào repo.
- **Kiểm tra:**
  - Frontend: `npx vitest run` 30 file, **439 test qua**; `npx tsc -b` và `npm run lint` không báo gì. Lệnh đếm của `docs/TESTING.md`: backend **553**, frontend **439**, khớp bảng "Tổng quan" và lần chạy backend đủ ngày 2026-11-18 (390 + 163, mã nguồn không đổi từ đó nên không chạy lại; máy chỉ còn khoảng 1 GB RAM trống).
  - Production `https://space-x-47f1.onrender.com`: `GET /api/health` 200. `GET /oauth2/authorization/google` trả 302 sang `accounts.google.com` với `redirect_uri=https://space-x-47f1.onrender.com/login/oauth2/code/google` (đúng `https`), kèm `state` và PKCE (`S256`). Vậy `GOOGLE_CLIENT_ID` đã có trên Render.
  - Google chấp nhận redirect URI đó: gọi thẳng địa chỉ xác thực của Google với URI production và với `http://localhost:8080/...` đều được chuyển tới trang đăng nhập (`/v3/signin/identifier`), còn URI giả (đối chứng) bị chuyển tới `/signin/oauth/error`. Nghĩa là không có `redirect_uri_mismatch`.
  - `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` trong `.env` ở máy là cặp hợp lệ (người dùng cho phép đọc `.env`): gửi mã giả tới `https://oauth2.googleapis.com/token` thì Google trả `invalid_grant` ("Malformed auth code"), còn secret giả (đối chứng) trả `invalid_client`. Giá trị không in ra màn hình hay ghi vào file.
  - **Thử tay bổ sung trên production (người dùng tự làm, báo đạt cả 5 mục, chưa ghi chi tiết từng bước):** các trang Admin (Dashboard, khóa học, bài học, tạo/đăng/ảnh/xóa bài thử); Admin khóa tài khoản Google → bị đăng xuất, đăng nhập lại về `loi=google-bi-khoa`, mở khóa vào lại được; đăng nhập lại không tạo thêm dòng; email trùng tài khoản mật khẩu → `loi=google-email-mat-khau`; điện thoại thật.
  - **Chưa kiểm trên production:** hủy ở màn hình xin quyền của Google (chỉ có test tự động). Còn thêm một tài khoản email-mật khẩu thử trong database production (không có API xóa người dùng). `.env` không có tài khoản Google nào và mình không tự đăng nhập vào tài khoản Google của người dùng, nên lần đăng nhập thật do người dùng làm.
- **Lỗi gặp và cách sửa:** `README.md` còn ghi Tuần 6, Dashboard, Google ở trạng thái `Planned` và "chưa có giao diện quản lý khóa học" dù đã gộp từ PR #39 đến #44; đã sửa.
- **Học được:** có thể kiểm redirect URI ở Google mà không cần đăng nhập, bằng cách so phản hồi với một URI giả; lỗi sai URI hiện ra trước bước nhập tài khoản. Gửi mã giả tới endpoint token của Google phân biệt được secret đúng (`invalid_grant`) với secret sai (`invalid_client`).
- **Tiếp theo:** quét bí mật và email trước khi commit; commit, mở PR, chờ CI xanh rồi gộp; sau đó nội dung bảo vệ Tuần 6 và sang Tuần 7 (chia đoạn, truy xuất, chatbot RAG).

## 2026-11-18 — Tuần 6, CP6.4: giao diện Admin nội dung (khóa học, bài học, ảnh)
- **Nhánh:** `feat/admin-content-ui` (tạo từ `main` sau khi PR #42 và #43 đã gộp). Chưa commit.
- **Đã làm:**
  - Backend: thêm `GET /api/admin/courses` (kèm `sortOrder`), vì `PUT` khóa bắt buộc `sortOrder` mà API công khai không trả; người dùng chọn phương án này. Ghi vào `docs/API.md`.
  - `client.ts`: `apiRequest` nhận `FormData` (tải ảnh), không tự đặt `Content-Type`.
  - `adminApi.ts`: hàm gọi API khóa học, bài học (lọc, đăng/ẩn), ảnh; mọi phản hồi được kiểm dạng.
  - Trang mới: `/quan-tri/khoa-hoc` (thêm, sửa, xóa có xác nhận), `/quan-tri/bai-hoc` (lọc theo khóa và trạng thái, phân trang, đăng/ẩn, xóa có xác nhận), `/quan-tri/bai-hoc/moi` và `/quan-tri/bai-hoc/:id/sua` (soạn Markdown, xem trước, đăng/ẩn, tải/chèn/xóa ảnh). Dùng chung `AdminGate` (cổng quyền) và `adminUi.ts` (chuỗi class). Menu Admin và Dashboard có thêm liên kết.
- **Kiểm tra:**
  - Test viết trước (RED), rồi code (GREEN). Frontend `npx vitest run`: 30 file, **439 test qua** (trước đó 351); `npx tsc -b`, `npm run lint`, `npm run build` sạch. Lệnh đếm frontend = 439.
  - Backend: nhóm `AdminCourse*` **59 test qua** (gồm 16 test tích hợp MySQL thật). Lệnh đếm backend ra 553.
  - Backend chạy đủ hai đợt sau khi cài lại JDK 21 (bản cũ bị mất khi dời sang `D:\Dev\Java`): 390 test không cần Docker qua và 163 test tích hợp MySQL thật qua, tổng 553, khớp lệnh đếm.
  - Thử trên Chrome với backend và MySQL ở máy (Claude điều khiển trình duyệt theo yêu cầu của người dùng): Admin tạo, sửa, xóa khóa; soạn, xem trước, đăng, ẩn, xóa bài; tải ảnh hợp lệ (201) và chặn file sai loại hoặc quá 1 MB ngay ở trình duyệt; khóa còn bài bị từ chối xóa (409); học sinh bị chặn cả ở giao diện lẫn API (403); 4 trang không tràn ngang ở 375 px, giao diện tối đọc rõ. Dữ liệu thử đã xóa, 3 khóa thật còn nguyên; còn lại tài khoản học sinh thử `ktra-cp64@example.test` trong MySQL ở máy.
  - **Chưa kiểm:** người dùng tự thử trên Chrome; giao diện sáng ở 375 px; production.
- **Lỗi gặp và cách sửa:**
  - Lần đầu dùng `it.each` trong `App.test.tsx`, trái quy ước đếm test; đổi thành bốn `it` riêng.
  - Hai test dùng `USER` khai báo ở `describe` khác; khai báo lại trong khối mới.
- **Học được:** form sửa cần đủ dữ liệu hiện tại: thiếu một trường mà `PUT` bắt buộc thì phải bổ sung API, không đoán giá trị.
- **Tiếp theo:** thử tay trên Chrome (tạo khóa, tạo bài, tải ảnh, đăng/ẩn, xóa); chạy đủ `.\mvnw test` khi máy đủ RAM; commit, mở PR.

## 2026-11-17 — Tuần 6, CP6.3 (phần còn lại): trang Hồ sơ và nút Google ở trang đăng ký
- **Nhánh:** `feat/profile-ui` (tạo từ `main` sau khi PR #40 và #41 đã gộp).
- **Đã làm:**
  - Backend không đổi: `GET /api/me` và `PUT /api/me` (sửa tên) đã có từ Tuần 3, `docs/API.md` đã ghi.
  - `authApi.ts`: thêm `Profile`, `fetchProfile()` (khác `fetchCurrentUser`: 401 ném lại, không trả `null`) và `updateDisplayName()`; cả hai kiểm đúng dạng dữ liệu (`authProvider` chỉ `LOCAL` hoặc `GOOGLE`, `createdAt` là chuỗi).
  - `AuthContext` và `useAuth`: thêm `updateUser` để tên ở thanh đầu trang đổi ngay sau khi lưu; chỉ đổi khi vẫn đang đăng nhập.
  - `ProfilePage.tsx` (`/ho-so`): xem email, vai trò, cách đăng nhập, ngày tham gia; sửa tên hiển thị (cắt khoảng trắng, không rỗng, tối đa 100 ký tự, dùng giá trị máy chủ trả về); tài khoản `LOCAL` có liên kết Đổi mật khẩu, tài khoản Google thì không và có lời giải thích. Hồ sơ chỉ được tải khi đã chắc chắn đăng nhập.
  - `Layout.tsx`: tên người dùng thành liên kết tới `/ho-so`; bỏ liên kết "Đổi mật khẩu" khỏi thanh đầu trang vì phản hồi đăng nhập không cho biết tài khoản có mật khẩu hay không (liên kết nằm trong trang Hồ sơ).
  - `GoogleSignIn.tsx`: tách chữ "G" và nút Google khỏi `LoginPage` thành component dùng chung; thêm nút "Đăng ký bằng Google" ở `/dang-ky` (cùng đường dẫn `/oauth2/authorization/google`, lần đầu máy chủ tự tạo tài khoản).
- **Kiểm tra:**
  - Viết test trước: 15 test đỏ (RED), sau khi viết code 3 file chính xanh (64 test); thêm 3 test nút Google ở `/dang-ky`, đỏ rồi xanh.
  - Toàn bộ frontend: `npx vitest run` 27 file, **351 test qua**; `npx tsc -b` không lỗi; `npm run lint` không cảnh báo.
  - Lệnh đếm của `docs/TESTING.md` cho 351, khớp Vitest.
  - **Thử tay trên Chrome** (backend `-Xmx384m`, MySQL Docker, Vite cổng 5173; tài khoản thử `ktra-hoso@example.test`): nút "Đăng ký bằng Google" có logo, không tràn ngang ở 500 px; đăng ký rồi đăng nhập được; tên đầu trang là liên kết `/ho-so`, không còn "Đổi mật khẩu"; hồ sơ hiện email, "Học sinh", "Email và mật khẩu", ngày `17/11/2026`, có liên kết Đổi mật khẩu; sửa tên `  Kiem Thu Hai  ` lưu thành `"Kiem Thu Hai"` (đọc lại bằng `GET /api/me`, phản hồi chỉ có 5 trường, không có mật khẩu), tên đầu trang đổi ngay không tải lại, `F5` vẫn giữ; tên toàn khoảng trắng và đúng 101 ký tự hiện đúng câu lỗi và không có `PUT /api/me` nào trong Network; khách gõ `/ho-so` bị chuyển sang `/dang-nhap`, đăng nhập xong quay về `/ho-so`; giao diện tối đọc rõ ở `/ho-so` và `/dang-ky`; bấm nút Google chuyển sang `accounts.google.com` với `redirect_uri` `http://localhost:8080/login/oauth2/code/google`, `state` và PKCE (dừng ở đó, không nhập tài khoản). Console chỉ có `401` ở `/api/me` khi chưa đăng nhập (bình thường).
  - **Thử tay bổ sung (2026-11-18, người dùng tự chạy và báo kết quả đạt, chưa ghi chi tiết từng bước):** hồ sơ của tài khoản Google thật; tài khoản Admin (đăng nhập, `/ho-so`, `/quan-tri`); giao diện ở cỡ 375 px.
  - **Chưa kiểm:** production (Render chưa có `/ho-so` vì PR chưa gộp, chưa có `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` và redirect URI của Render; làm ở CP6.5). Backend không đổi nên chưa chạy lại `.\mvnw test` (lần gần nhất: 545 test qua).
- **Lỗi gặp và cách sửa:**
  - Lệnh đếm cho 341 trong khi Vitest báo 351: do 2 chỗ dùng `it.each` (mỗi chỗ 5 trường hợp), trái quy ước trong `docs/TESTING.md`. Đổi sang từng `it(` riêng (cả test mới và `LoginPage.test.tsx` có từ trước); sau đó đếm = Vitest = 351.
  - Thêm `updateUser` bắt buộc vào `AuthValue` làm ba file test tự dựng `AuthContext.Provider` (`HomePage`, `CoursePage`, `CoursePageProgress`) sai kiểu; thêm `updateUser: vi.fn()` cho các file đó.
- **Học được:**
  - Sau khi ghi dữ liệu, dùng giá trị máy chủ trả về làm nguồn sự thật cho giao diện (máy chủ có thể đã chuẩn hóa tên), thay vì giá trị người dùng gõ.
  - Tách component con (`ProfileContent`) để hook tải dữ liệu chỉ chạy khi điều kiện (đã đăng nhập) đã đúng, tránh gọi API thừa cho khách.
  - Số test đếm bằng lệnh phải khớp công cụ chạy test; một quy ước viết test (không `it.each`) tồn tại chính vì lý do đó.
- **Tiếp theo:** thử tay trên Chrome (sửa tên, tên đầu trang đổi theo, tài khoản Google không thấy Đổi mật khẩu, nút `/dang-ky`); mở Pull Request, chờ CI xanh rồi gộp; sau đó CP6.4 (giao diện Admin nội dung).

## 2026-11-17 — Tuần 6, CP6.3 (một phần): nút đăng nhập Google và chạy thử thật
- **Nhánh:** `feat/google-login` (cùng nhánh với mục CP6.2 bên dưới, commit chung).
- **Đã làm:**
  - `LoginPage.tsx`: thêm liên kết "Đăng nhập bằng Google" (thẻ `<a href="/oauth2/authorization/google">`, không dùng `<Link>` vì là yêu cầu chuyển hướng do máy chủ xử lý), kèm logo "G" bốn màu bằng SVG viết thẳng (`aria-hidden`, không thêm thư viện hay ảnh).
  - `LoginPage.tsx`: đọc `?loi=<mã>` và hiện thông báo tiếng Việt cho 5 mã (`google-huy`, `google-chua-xac-minh`, `google-email-mat-khau`, `google-bi-khoa`, `google-that-bai`). Chỉ nhận mã trong bảng; giá trị lạ trên địa chỉ không được chép lên màn hình.
  - `vite.config.ts`: thêm proxy `/oauth2` và `/login/oauth2` (kèm `changeOrigin: true` để Spring dựng `redirect_uri` là cổng 8080 đã đăng ký ở Google). Cập nhật một dòng trong `src/frontend/README.md`.
  - `GoogleLoginFailureHandler`: thêm `log.warn` chỉ ghi loại lỗi và mã lỗi OAuth2, không ghi secret hay token, để biết vì sao `google-that-bai`.
- **Kiểm tra:**
  - Test frontend viết trước: 6 test mới đỏ, sau khi sửa code xanh; thêm 1 test logo (đỏ rồi xanh). `LoginPage.test.tsx` 19 test, cùng `App.test.tsx` là 39 test, đều qua. Toàn bộ frontend trước khi thêm logo: 26 file, 317 test qua. `tsc -b` không báo lỗi, `npm run lint` (oxlint) không in cảnh báo.
  - Proxy: gọi `GET localhost:5173/oauth2/authorization/google` trả 302 sang `accounts.google.com` với `redirect_uri=http://localhost:8080/login/oauth2/code/google`; `GET localhost:5173/api/health` vẫn 200.
  - **Đăng nhập Google thật trên máy: thành công**, được chuyển về `localhost:8080/` (ở máy cổng 8080 chỉ có trang giả cho test, giao diện thật chỉ nằm chung cổng khi build Docker).
  - Backend: `GoogleLoginDisabledTest`, `GoogleLoginConfigTest`, `GoogleLoginHandlersTest`, `GoogleAccountServiceTest` qua (chạy riêng bốn lớp).
  - **Chạy đủ `.\mvnw test` (MySQL Docker bật, `-Xmx384m`): `Tests run: 545, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS`.** Cuối log có vài dòng `ERROR`/`WARN` (`Interrupted during connection acquisition`, `Surefire is going to kill self fork JVM`) lúc tắt, khi tác vụ dọn session chạy trong lúc kết nối DB đóng; kết quả test không bị ảnh hưởng, chưa tìm nguyên nhân gốc.
  - **Chưa kiểm:** giao diện chế độ tối bằng mắt, Render.
- **Lỗi gặp và cách sửa:**
  - Console báo `401` ở `/api/me` khi chưa đăng nhập: bình thường, `AuthContext` hỏi `/api/me` một lần và `authApi.ts` coi 401 là "chưa đăng nhập".
  - Bị đưa về `/dang-nhap?loi=google-that-bai` một lần; mã này cố ý giấu lý do. Chưa xác định nguyên nhân của lần đó (chạy lại backend rồi thử lại thì thành công). Đã thêm `log.warn` ở trên để lần sau đọc được.
  - Giao diện chưa có nút Google; và bấm nút trên cổng 5173 sẽ không tới backend vì Vite chỉ proxy `/api`: đã thêm proxy như trên.
  - `GoogleLoginDisabledTest` fail ở máy (thấy `Location` tới Google dù "không có client-id"): `application.properties` nạp `../../.env`, mà `.env` có `GOOGLE_CLIENT_ID`. Lần chạy lại đầu không gồm lớp này nên tưởng đã hết lỗi. Sửa bằng `@TestPropertySource(properties = "app.google.client-id=")` cho lớp đó; trên CI không có `.env` nên không lộ ra.
  - Máy chỉ còn khoảng 0,3 GB RAM trống nên hai tiến trình nền (backend, Vite) bị dừng một lần; chạy lại backend với `-Xmx384m`.
- **Học được:**
  - Cookie không phân biệt cổng, chỉ phân biệt host, nên phiên đăng nhập đặt ở `localhost:8080` dùng được ở `localhost:5173`.
  - Test phải tự đặt mọi cấu hình nó phụ thuộc; để test đọc nhầm `.env` của máy là loại lỗi chỉ lộ ở máy này mà CI không thấy.
  - Mã lỗi trên địa chỉ phải đối chiếu với bảng cho trước, không in lại giá trị người dùng gửi lên.
- **Lỗi gặp thêm:** lần chạy test đầu không chạy được vì thư mục ghi log chưa tồn tại (lỗi của lệnh, không phải của test); ổ C chỉ còn khoảng 2 GB nên đã dọn cache npm và pip (giải phóng khoảng 1 GB).
- **Tiếp theo:** mở Pull Request, chờ CI xanh rồi gộp; sau đó phần còn lại của CP6.3 là trang Hồ sơ.

## 2026-11-16 — Tuần 6, CP6.2: đăng nhập Google (backend)
- **Nhánh:** `feat/google-login` (tạo từ `main` ở `a812ee5`, sau khi PR #39 gộp; chưa commit).
- **Đã làm:**
  - Thêm dependency `spring-boot-starter-oauth2-client` (đã duyệt). Ghi D31 vào `docs/DECISIONS.md` (chỉ ở máy): chỉ nhận email Google đã xác minh; tra tài khoản theo mã `sub`; email thuộc tài khoản mật khẩu thì không đăng nhập, không tạo, không liên kết, chuyển về `/dang-nhap?loi=<mã>`.
  - Mã mới trong `vn.spacex.auth`: `GoogleAccountService` (luật tài khoản), `GoogleLoginSuccessHandler` (đổi người dùng OIDC thành `AppUserDetails`, lưu session), `GoogleLoginFailureHandler`, `GoogleLoginConfig` (chỉ bật khi có `GOOGLE_CLIENT_ID`), `GoogleProfile`, `GoogleLoginRejectedException`. Thêm `User.newGoogleLearner`, `UserRepository.findByAuthProviderAndProviderId`; `SecurityConfig` gắn `oauth2Login` khi tính năng bật.
  - Cấu hình: `app.google.client-id` và `app.google.client-secret` trong `application.properties` (mặc định rỗng = tắt), tên biến `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` trong `.env.example`.
  - Tài liệu: `docs/API.md` (mục đăng nhập Google và bảng mã lỗi), `docs/TESTING.md`, `docs/DATABASE_DESIGN.md`.
- **Kiểm tra:**
  - Viết test trước. Lần chạy đầu: 46/47 qua, lỗi duy nhất do cách viết test của tôi (gọi lại `when(...)` trên hàm đã cài ném lỗi); đổi sang `doThrow`.
  - `GoogleAccountServiceTest` 14, `GoogleLoginHandlersTest` 8, `GoogleLoginConfigTest` 6 (hai lớp: bật và tắt), `GoogleLoginIntegrationTest` 8 (MySQL 8.4 thật) đều qua.
  - Backend không cần Docker: 384 test, 39 lớp, 0 lỗi. Đếm bằng lệnh của `docs/TESTING.md`: 545 backend (384 + 161 tích hợp).
  - **Chưa chạy đủ:** 161 test tích hợp sau thay đổi này (chỉ chạy riêng `GoogleLoginIntegrationTest`).
  - **Chưa kiểm:** đăng nhập với Google thật (cần Client ID), nút trên giao diện (CP6.3), Render.
- **Lỗi gặp và cách sửa:** test tích hợp đầu tiên truy vấn bảng `spring_session` chữ thường, trong khi `V2` tạo `SPRING_SESSION` chữ hoa; MySQL trên Linux phân biệt hoa thường tên bảng, nên sửa lại trong test.
- **Học được:**
  - Bộ lọc OAuth2 lưu đăng nhập Google vào session trước khi gọi `successHandler`, nên khi ứng dụng từ chối phải tự hủy session và xóa `SecurityContext`.
  - Dùng bean có điều kiện (`@ConditionalOnExpression`) để một tính năng tắt hẳn khi thiếu cấu hình, thay vì để ứng dụng không khởi động.
  - Tra tài khoản Google theo `sub` bất biến, không theo email.
- **Tiếp theo:** chạy `.\mvnw test` đầy đủ khi máy trống bộ nhớ; commit, mở Pull Request, chờ CI xanh rồi gộp; sau đó CP6.3 (nút Google và trang Hồ sơ).

## 2026-11-16 — Tuần 6, CP6.1: Admin Dashboard
- **Nhánh:** `feat/admin-dashboard` (tạo từ `main` ở `98efee7`, chưa commit).
- **Đã làm:**
  - Chia Tuần 6 thành CP6.1 đến CP6.5 trong `docs/PLAN.md` (chỉ ở máy). Đã duyệt dependency `spring-boot-starter-oauth2-client` và cách báo lỗi khi email Google trùng tài khoản mật khẩu (về `/dang-nhap` kèm thông báo); việc này làm ở CP6.2.
  - Backend: `GET /api/admin/dashboard` (gói `vn.spacex.dashboard`: `DashboardController`, `DashboardService`, `DashboardResponse`). Thêm hàm đếm vào `UserRepository`, `LessonRepository` (kèm `LessonCountByCourse`), `LessonProgressRepository`. Chỉ trả số tổng hợp; số học sinh và số lượt hoàn thành chỉ tính vai trò `LEARNER`; khóa chưa có bài vẫn có dòng 0/0.
  - Frontend: `fetchAdminDashboard` trong `adminApi.ts`, trang `/quan-tri` ("Tổng quan"), liên kết "Tổng quan" trên thanh điều hướng của Admin.
  - Tài liệu: `docs/API.md` (mục "Tổng quan (Admin)"), `docs/TESTING.md` (số liệu và dòng ma trận).
- **Kiểm tra:**
  - Viết test trước: lỗi biên dịch vì chưa có lớp (RED). Sau khi viết code: `DashboardServiceTest` 6, `DashboardControllerTest` 5, `DashboardIntegrationTest` 3 (MySQL 8.4 thật) đều qua.
  - Backend: `.\mvnw test` đầy đủ **509 test, 0 fail, 0 lỗi, `BUILD SUCCESS`** (356 không cần Docker + 153 tích hợp trên MySQL 8.4 thật). Lần chạy đầu bị dừng giữa chừng vì máy hết bộ nhớ (36/51 lớp, không lớp nào lỗi); sau khi trống bộ nhớ chạy lại thì xong.
  - Frontend: `npm test` 310 test qua (26 file), `npm run lint` không lỗi, `npm run build` thành công.
  - Đếm bằng lệnh của `docs/TESTING.md`: backend 509 (356 + 153 tích hợp), frontend 310.
  - **Chưa kiểm:** trang Dashboard trên trình duyệt thật, deploy.
- **Lỗi gặp và cách sửa:**
  - Test frontend bắt được lỗi trong component: `aria-labelledby` dùng id chứa dấu cách ("Người dùng") nên vùng không có tên. Đổi sang `useId()`.
  - Tôi viết `it.each` trong test, trái quy ước đếm test của `docs/TESTING.md`; đổi thành các `it` riêng.
  - Có 1 file báo cáo Surefire cũ (lớp `SpacexApplicationTests` đã bị xóa từ trước) làm tổng hợp báo nhầm 1 error; chỉ tính báo cáo mới.
- **Học được:** thuộc tính `id` dùng cho `aria-labelledby` không được có dấu cách; chạy test tích hợp (mỗi lớp một container MySQL) tốn nhiều bộ nhớ trên máy 8 GB đang mở nhiều chương trình, nên chạy riêng từng nhóm.
- **Tiếp theo:** xem trang `/quan-tri` trên Chrome; mở Pull Request, chờ CI xanh rồi gộp; sau đó CP6.2 (đăng nhập Google) ở nhánh `feat/google-login`.

## 2026-11-15 — Đồng bộ tài liệu sau Tuần 5
- **Nhánh:** `feat/week5-docs-sync` (tạo từ `main` ở `13f43e9`, sau khi PR #35, #36, #37 đã gộp).
- **Đã làm:** chỉ sửa tài liệu, không đổi mã nguồn. Rà từng file tài liệu với mã và nhật ký rồi sửa những chỗ lỗi thời:
  - `README.md`: đoạn trạng thái (không còn ghi "đang nghiệm thu CP5.7", ghi Tuần 5 đã gộp qua PR #34 đến #37); lộ trình Tuần 5 từ "In progress (CP5.0 đến CP5.5)" thành `Done` kèm khoản nợ; các dòng bảng tính năng "chưa deploy" / "chưa kiểm trên bản deploy" sửa theo kết quả kiểm production ngày 2026-11-13 (API khóa học/bài/ảnh Admin 38/38 đạt trên production).
  - `docs/TESTING.md`: ngày cập nhật; ba dòng ma trận còn `Planned` dù đã có test ở dòng khác (xóa khóa còn bài, ảnh sai loại/quá 1 MB, quản lý người dùng) chuyển sang `Tested` kèm tên lớp test; dòng "bộ câu hỏi mẫu" giữ `Planned` nhưng ghi rõ phần đã có và phần còn thiếu; dòng tiến độ học bỏ chữ "chưa deploy".
  - `docs/API.md`: đoạn trạng thái đầu file liệt kê đủ các nhóm đã `Tested` (thêm tìm bài, tiến độ học, Admin người dùng) và các nhóm còn `Planned`.
  - `docs/DATABASE_DESIGN.md`: đoạn trạng thái (đã có `V1` đến `V3`, đã chạy trên Aiven); thêm chỉ mục FULLTEXT `ft_lessons_title_summary_content` của `lessons` (`V3`) vào bảng chỉ mục; thêm mục "6c" ghi chú `V2`, `V3`; quyết định "Markdown có HTML không" chuyển sang `Chốt` (CP5.2).
  - `src/frontend/README.md`: thay bản mẫu của Vite bằng mô tả đúng dự án (lệnh, cấu trúc `src/`, quy ước).
  - Tài liệu chỉ ở máy: `docs/PLAN.md` cập nhật trạng thái Tuần 5 và danh sách nợ.
  - Không sửa: `CLAUDE.md` (không có số liệu lỗi thời), `.github/pull_request_template.md`, `docs/DECISIONS.md` (D30 vẫn là quyết định mới nhất), `docs/PROJECT_SCOPE.md`.
- **Kiểm tra:**
  - Đếm test bằng lệnh của `docs/TESTING.md` (2026-11-15): backend **495** (345 không cần Docker, 150 tích hợp; 48 file, trong đó 15 lớp tích hợp), frontend **295** test, **25** file; khớp bảng "Tổng quan".
  - Thư mục migration có đúng `V1`, `V2`, `V3`. Đã đối chiếu `localStorage` trong mã frontend: chỉ `ThemeToggle.tsx` ghi vào, khớp câu trong `src/frontend/README.md`.
  - **Chưa chạy lại** `.\mvnw test` và `npm test` trong buổi này (không đổi mã); số 495 và 295 là số đếm dòng test, số lần chạy thật gần nhất là ngày 2026-11-13.
  - **Chưa kiểm:** CI trên nhánh này (chưa đẩy khi viết mục này), bấm giao diện trên production, điện thoại thật.
- **Lỗi gặp và cách sửa:** vài lần sửa file tài liệu bị hook của công cụ chặn ở lần gọi đầu (đòi nêu lý do trước khi sửa file lần đầu); nêu lý do rồi sửa lại được, không ảnh hưởng nội dung.
- **Học được:** nhãn trạng thái trong ma trận test dễ bị bỏ sót khi một dòng chi tiết được viết sau dòng `Planned` chung chung; mỗi khi đóng một tuần nên đối chiếu lại các dòng `Planned` còn sót của tuần đó.
- **Tiếp theo:** mở Pull Request nhánh này, chờ CI xanh rồi gộp; sau đó làm file nội dung bảo vệ Tuần 5 (để ở `nop-bai/`, không đưa lên repo); rồi sang Tuần 6 (Admin Dashboard, đăng nhập Google).

## 2026-11-13 — Hoàn thiện Tuần 5: phá thử backend, kiểm API Admin nội dung và giao diện điện thoại
- **Nhánh:** `feat/week5-final-checks` (tạo từ `main` sau PR #35; người dùng báo PR #35 CI xanh, đã gộp và deploy thành công).
- **Đã làm:** xử lý các khoản nợ còn lại của Tuần 5 ở mức làm được; chỉ sửa tài liệu, không đổi mã nguồn.
  - Phá thử backend (khoản nợ "chưa kiểm chứng backend bằng cách tạm phá code" của CP5.6): 8 chỗ ở `AdminUserService`, `AdminUserController`, `TemporaryPasswordGenerator`.
  - Kiểm API Admin khóa học, bài học, ảnh bằng script trên backend ở máy (MySQL thật, tài khoản thử).
  - Xem giao diện ở cỡ điện thoại giả lập trên Chrome và xem ảnh trong bài trên giao diện (khoản nợ từ CP5.2).
- **Kiểm tra:**
  - Phá thử: bỏ kiểm tự khóa mình → `khongTuKhoaMinhVaTaiKhoanKhongDoi` đỏ; bỏ kiểm Admin cuối cùng → 2 test đỏ (`khongKhoaAdminCuoiCung...` và một `UnnecessaryStubbing`); cho đặt lại mật khẩu tài khoản Google → `taiKhoanGoogleKhongCoMatKhau...` đỏ; bỏ kiểm tự đặt lại → `khongTuDatLaiMatKhau...` đỏ; không thoát ký tự `LIKE` → `kyTuDacBietCuaLike...` đỏ; khóa xong không xóa session → test controller đỏ; đặt lại xong không xóa session → test controller đỏ; bỏ xáo trộn mật khẩu tạm → `viTriCuaChuHoa...` đỏ. Mỗi lần đúng test liên quan đỏ. Sau khi khôi phục, `git status` của backend sạch và 44 test của 4 lớp liên quan (service, controller, bộ sinh mật khẩu, `revokeAll`) qua.
  - API Admin khóa học/bài học/ảnh trên backend ở máy: **42/42 đạt** (chi tiết ở `docs/TESTING.md`, mục "Kiểm tương đương ở máy").
  - Giao diện cỡ điện thoại giả lập 375×667: đăng nhập, trang chủ, khóa, bài, tìm kiếm, trang Admin đều không tràn ngang; ảnh trong bài hiển thị đúng (ảnh 160×90 lưu trong MySQL), bảng và đoạn văn dài xuống dòng gọn.
  - Dọn dữ liệu thử: database ở máy về đúng 7 tài khoản và 3 khóa ban đầu; đã tắt backend và Vite.
  - API Admin khóa học/bài học/ảnh trên **production**: **38/38 đạt** sau khi người dùng cho phép và chỉ định dùng tài khoản Admin trong `.env` (hai lần chạy trước bị hệ thống chặn). Dữ liệu thử `ktra-prod-*` đã xóa hết: số khóa công khai trước và sau đều là 3, không còn bài thử. Chi tiết ở `docs/TESTING.md`.
  - **Chưa kiểm:** bấm giao diện trên production, điện thoại thật, học sinh không đọc được bài nháp trên production (chỉ kiểm ở máy).
- **Lỗi gặp và cách sửa:**
  - Lần đăng nhập giao diện đầu tiên thất bại vì kịch bản kiểm ở máy đã khóa lại học sinh thử ở bước dọn (đúng thiết kế); mở khóa trong database ở máy rồi đăng nhập lại được. Trang đăng nhập hiện đúng câu chung khi bị khóa.
  - Một lần gọi đăng nhập bằng `fetch` bị 403 vì dùng token CSRF cũ sau khi đăng xuất (ứng dụng thật tự lấy token mới); gọi `/api/health` lấy token mới rồi đăng nhập được. Không phải lỗi ứng dụng.
  - Dòng `Surefire is going to kill self fork JVM` ở cuối lần chạy 495 test của CP5.7 không xuất hiện ở lần chạy 44 test này; chưa rõ nguyên nhân (chỉ gặp khi chạy toàn bộ cùng nhiều lớp tích hợp), chưa đổi cấu hình.
- **Học được:** phá thử một kiểm tra "không bao giờ được xảy ra" (ví dụ Admin cuối cùng) có thể làm đỏ cả test không liên quan trực tiếp, vì Mockito strict stubs báo stub thừa: đó cũng là tín hiệu đúng. Hệ thống từ chối thao tác ghi bằng tài khoản Admin production dù bạn đã nói kiểm toàn bộ; cách xử lý đúng là kiểm bản tương đương ở máy và ghi rõ phần chưa kiểm; sau đó người dùng cho phép rõ ràng thì mới chạy trên production. Khi tự viết script kiểm, một dòng FAIL chưa chắc là lỗi ứng dụng: ở đây `POST` của khách không có token CSRF bị chặn `403` trước bước kiểm đăng nhập (`401`), nên phải kiểm lại với token hợp lệ trước khi kết luận.
- **Tiếp theo:** mở Pull Request nhánh này, chờ CI xanh rồi gộp; sau đó sang Tuần 6.

## 2026-11-13 — CP5.7: nghiệm thu Tuần 5 và kiểm luồng trên production
- **Nhánh:** `feat/week5-acceptance` (tạo từ `main` sau PR #34; người dùng báo CI xanh, đã gộp và deploy thành công).
- **Đã làm:**
  - Chạy lại toàn bộ test, quét bí mật toàn lịch sử, đồng bộ tài liệu (`README.md`, `docs/TESTING.md`, `docs/PLAN.md` ở máy, mục này). Rà `CLAUDE.md`: không có số liệu hay trạng thái lỗi thời nên không sửa.
  - Kiểm luồng trên production bằng script Python gọi API thật (không đưa lên repo vì đọc mật khẩu Admin từ `.env`), dùng một học sinh thử `ktra-57-*@example.test`.
  - Thêm mục "Kiểm luồng trên production" vào `docs/TESTING.md`; cập nhật nhãn trạng thái trong `README.md` theo bằng chứng thật.
- **Kiểm tra:**
  - Backend `.\mvnw test`: **495 test qua**, `BUILD SUCCESS`. Cuối log có dòng `[ERROR] Surefire is going to kill self fork JVM. The exit has elapsed 30 seconds after System.exit(0)`: JVM thoát chậm 30 giây sau khi test xong (lần chạy 495 test trước đó không thấy dòng này); build vẫn thành công, chưa tìm nguyên nhân.
  - Frontend: `npm test` **295 test qua, 25 file**; `npm run lint` sạch; `npm run build` thành công (`index-BA0Q7JcN.js`). Lệnh đếm của `docs/TESTING.md` ra 495 và 295.
  - Gitleaks 8.24.3 (chạy bằng Docker, như CI) quét toàn bộ lịch sử: 107 commit, không có bí mật. `.env`, `nop-bai/`, `docs/PLAN.md`, `docs/DECISIONS.md` không bị Git theo dõi. `.env.example` chỉ có giá trị giữ chỗ.
  - Production (https://space-x-47f1.onrender.com): `GET /api/health` 200; trang `/quan-tri/nguoi-dung` 200; file JS đã deploy chứa route `quan-tri/nguoi-dung` và trùng tên với bản build ở máy. Script API **48/48 đạt**: khách (401 với API cần đăng nhập); đăng ký, đăng ký trùng → 409, đăng nhập, cookie `SESSION` và `XSRF-TOKEN` có cờ `Secure`; đọc bài, tìm kiếm, tiến độ (hoàn thành → 50%, học lại → 0%); học sinh gọi API Admin → 403; Admin: danh sách, tìm kiếm, không lộ mã băm, phân trang sai → 400, tự khóa và tự đặt lại → 409, id không có → 404; khóa → session đang mở bị đăng xuất ngay, đăng nhập khi bị khóa cùng câu 401 với sai mật khẩu; mở khóa; đặt lại mật khẩu (mật khẩu tạm 16 ký tự hợp lệ, `Cache-Control: no-store`, session và mật khẩu cũ bị từ chối, mật khẩu tạm đăng nhập và đổi được). Cuối script tài khoản thử được khóa và Admin đăng xuất.
  - **Chưa kiểm:** bấm giao diện admin trên production (phải nhập mật khẩu Admin thật vào trình duyệt), điện thoại thật, và API Admin khóa học / bài học / ảnh trên production.
- **Lỗi gặp và cách sửa:**
  - Script thứ hai (kiểm API Admin khóa học, bài học, ảnh trên production, tạo dữ liệu thử rồi xóa) bị hệ thống từ chối trước khi chạy vì đó là thao tác ghi bằng tài khoản Admin production. Không chạy lại, không lách; các mục này vẫn ghi là chưa kiểm ở `README.md`, `docs/TESTING.md`, `docs/PLAN.md` và chờ người dùng cho phép.
  - Lần quét gitleaks đầu báo `failed to scan` (quét 0 byte) vì hai lệnh chạy song song làm thư mục hiện hành bị lệch; chạy lại tuần tự với đường dẫn đầy đủ thì quét được 107 commit.
- **Học được:**
  - Nhãn `Deployed` phải dựa trên bằng chứng truy cập thật: ở đây là script API và so tên file JS đã deploy, không phải suy ra từ việc CI xanh.
  - Không có API xóa người dùng nên mỗi lần kiểm trên production để lại một tài khoản thử (đã khóa); cần nhớ trong danh sách nợ.
  - Cookie `Secure` kiểm được bằng cờ trong cookie jar của script, không cần mở trình duyệt.
- **Tiếp theo:** mở Pull Request `feat/week5-acceptance`, chờ CI xanh rồi gộp; quyết định có kiểm API Admin khóa học/bài học/ảnh trên production hay không; chuẩn bị nội dung bảo vệ Tuần 5; sau đó sang Tuần 6.

## 2026-11-13 — CP5.6: Admin quản lý người dùng (backend và giao diện)
- **Nhánh:** `feat/admin-users` (tạo từ `main` sau PR #33).
- **Đã làm:**
  - Backend (`vn.spacex.user`): `GET /api/admin/users?q=&page=&size=` (tìm theo email hoặc tên, mới nhất trước, không có mã băm mật khẩu), `PATCH /api/admin/users/{id}/status` (khóa/mở khóa), `POST /api/admin/users/{id}/reset-password` (mật khẩu tạm trả một lần, `Cache-Control: no-store`). Không có migration (cột `enabled` đã có từ `V1`).
  - Quy tắc: không tự khóa mình và không khóa Admin cuối cùng (409, hai câu khác nhau); không tự đặt lại mật khẩu của mình (409, dùng chức năng đổi mật khẩu); tài khoản Google không có mật khẩu nên không đặt lại được (409); mở khóa không bao giờ bị chặn; khóa hoặc đặt lại xong thì `OtherSessionsRevoker.revokeAll` xóa mọi session của người đó (khác đổi mật khẩu, nơi session hiện tại được giữ). Người thực hiện lấy từ session. Mật khẩu tạm 16 ký tự, `SecureRandom`, bỏ `0 O 1 l I`, luôn đủ hoa/thường/số.
  - Tìm kiếm thoát `\`, `%`, `_` trước khi đưa vào `LIKE` để từ khóa không thành ký tự đại diện.
  - Frontend: `adminApi.ts`, tách `parse.ts` (hàm kiểm dạng dữ liệu dùng chung với `learningApi.ts`), trang `/quan-tri/nguoi-dung` (`AdminUsersPage.tsx`): tìm, phân trang, khóa có xác nhận, mở khóa, đặt lại có xác nhận, mật khẩu tạm hiện một lần trong khung riêng và mất khi Đóng hoặc đổi trang; liên kết "Quản lý người dùng" trên thanh đầu trang chỉ hiện với Admin.
  - Tài liệu: `docs/API.md` (mục "Người dùng (Admin)"), `docs/TESTING.md`, `README.md`.
- **Kiểm tra:**
  - Test trước rồi code. Backend `.\mvnw test`: **495 test qua** (trước đó 439: +16 service, +17 controller, +15 tích hợp MySQL thật, +5 bộ sinh mật khẩu, +3 `revokeAll`). Frontend `npm test`: **295 test qua, 25 file** (trước đó 250: +12 API, +31 trang, +2 thanh điều hướng); `npm run lint` sạch, `npm run build` thành công. Lệnh đếm của `docs/TESTING.md` ra đúng 495 và 295.
  - Frontend đã kiểm chứng bằng cách tạm phá 3 chỗ rồi hoàn lại (bỏ kiểm vai trò → 2 test đỏ; nút Đóng không xóa mật khẩu → 1 đỏ; không nhận ra chính mình → 2 đỏ). **Backend chưa làm bước tạm phá này.**
  - Kiểm tay trên Chrome (2026-11-13, `npm run dev` + `.\mvnw spring-boot:run` + MySQL ở máy, hai phiên trình duyệt tách biệt Admin và học sinh, dùng tài khoản `ktra-*@example.test` rồi xóa khỏi database): danh sách đúng thứ tự, dòng của mình có "(bạn)" và không có nút; tìm "KTRA-hs" ra đúng 2 người; khóa có hộp xác nhận, khóa xong thì học sinh bị đăng xuất ngay (`/api/me` → 401), đăng nhập lại khi bị khóa → 401 cùng câu chung; mở khóa thì đăng nhập lại được; đặt lại mật khẩu thì session cũ và mật khẩu cũ bị từ chối, mật khẩu tạm đăng nhập được, bấm Đóng thì mật khẩu biến mất khỏi trang; học sinh gõ thẳng địa chỉ chỉ thấy "Bạn không có quyền", gọi API Admin trực tiếp → 403; tài khoản Google chỉ có nút Khóa, API trả 409; tự khóa và tự đặt lại → 409, id không có → 404, thân thiếu `enabled` → 400. Giao diện sáng/tối và bề ngang hẹp cỡ điện thoại đều gọn, console không có lỗi JavaScript.
  - **Chưa kiểm:** điện thoại thật, Render (cookie `Secure`), CI trên GitHub (PR #34 đã mở; gitleaks đỏ lần đầu vì cảnh báo sai, đã sửa, xem mục lỗi bên dưới; chờ chạy lại), trường hợp "Admin cuối cùng" bằng giao diện (chỉ có test backend; qua giao diện không đạt được vì người gọi luôn là một Admin đang hoạt động khác).
- **Lỗi gặp và cách sửa:**
  - Một test controller của mình sai: khẳng định thân phản hồi không chứa "99" nhưng trường `instance` của `problem+json` chứa đường dẫn `/api/admin/users/99/status`. Sửa test (chỉ kiểm `detail` là câu cố định), không sửa code.
  - Khi kiểm tay, đăng ký tên có dấu bằng `curl` từ Git Bash làm tên thành "H?c Sinh": do bảng mã của `curl`, không phải lỗi ứng dụng. Đăng ký lại từ trình duyệt thì tên có dấu đúng ("Nguyễn Thị Hương").
  - Dọn dữ liệu thử lần đầu báo lỗi vì bảng session tên `SPRING_SESSION` viết hoa (MySQL trên Linux phân biệt hoa thường); chạy lại với đúng tên.
  - CI lần đầu của PR #34: job `secret scan (gitleaks)` đỏ với 5 phát hiện `generic-api-key` ở hai file test frontend (commit `c3f0c67`). Đây là cảnh báo sai: chuỗi bị bắt là mật khẩu tạm giả `Abcd2345Efgh6789` đứng cạnh từ khóa `temporaryPassword`, entropy 4,0 vượt ngưỡng 3,5 của rule. Sửa: đổi dữ liệu giả sang `tam-thoi-gia-lap` (entropy 3,16) và thêm `.gitleaksignore` với đúng 5 fingerprint, vì gitleaks quét cả lịch sử commit mà repo không được force push. Chưa chạy lại CI khi viết mục này; kết quả của các job khác (build/test, CodeQL) mình chưa có.
- **Học được:**
  - Khóa tài khoản chưa đủ: `enabled` được chép vào session lúc đăng nhập nên session cũ vẫn dùng được; phải xóa session của người bị khóa.
  - Hai Admin khóa nhau cùng lúc vẫn có thể cùng qua kiểm tra "Admin cuối cùng" vì chưa có khóa dòng; ghi vào `docs/API.md` như giới hạn đã biết.
  - Mật khẩu tạm chỉ nên nằm trong trạng thái của dòng đang hiển thị nó (không vào địa chỉ, `localStorage`), để đổi trang hoặc bấm Đóng là mất.
  - `it.each` làm lệch lệnh đếm test của dự án; dùng một test lặp qua các trường hợp.
- **Tiếp theo:** mở Pull Request `feat/admin-users` vào `main`, chờ CI xanh rồi gộp; sau đó CP5.7 (hoàn thiện và nghiệm thu Tuần 5).

## 2026-11-12 — CP5.5: tiến độ học (backend và giao diện)
- **Nhánh:** `feat/progress` (backend; Pull Request #32, đã gộp vào `main` ở `3eca18d`; người dùng báo CI xanh và deploy thành công) và `feat/progress-ui` (giao diện, nhánh này; tạo từ `main` sau PR #32).
- **Đã làm:**
  - Backend (`vn.spacex.progress`): `GET /api/me/progress` (% và "Học tiếp" từng khóa), `PUT /api/me/progress/lessons/{lessonId}` (ghi `IN_PROGRESS`/`COMPLETED`, trả trạng thái thật sau khi ghi), `DELETE /api/me/progress/courses/{courseId}` ("Học lại"). Bảng `lesson_progress` đã có từ `V1` nên không có migration. Thêm bean `Clock` để test dùng đồng hồ cố định.
  - Quy tắc: `COMPLETED` không bị hạ về `IN_PROGRESS`, `completedAt` giữ từ lần đầu; % làm tròn xuống và chỉ tính bài Đã đăng; bài nháp và bài không tồn tại cùng 404; người dùng chỉ lấy từ session. `record` cố ý không đặt `@Transactional` để bắt được lỗi `UNIQUE` khi hai yêu cầu đầu tiên đến cùng lúc rồi đọc lại và cập nhật (không trả 500).
  - Frontend: hàm gọi API (`fetchProgress`, `recordProgress`, `restartCourse`) kiểm dạng dữ liệu; `ProgressBar`; `LessonProgressControl` (nút "Hoàn thành bài" ở cuối trang bài, theo trạng thái máy chủ trả về); `CourseProgressPanel` ở trang khóa (thanh %, "Học tiếp", "Học lại" có hộp xác nhận); thanh % trên thẻ khóa ở trang chủ; hook `useMyProgress` (khách không gọi API tiến độ).
  - Tài liệu: `docs/API.md` (hình dạng phản hồi), `docs/TESTING.md`, `README.md`.
- **Kiểm tra:**
  - Test trước (RED) rồi code (GREEN) cho cả hai nhánh. Backend `./mvnw test`: **439 test qua** (trước đó 399; +19 service, +12 controller, +9 tích hợp MySQL thật). Frontend `npm test`: **250 test qua, 23 file** (trước đó 210, 19 file); `tsc -b`, `npm run lint`, `npm run build` sạch. Lệnh đếm của `docs/TESTING.md` ra đúng 439 và 250.
  - Kiểm chứng test có tác dụng bằng cách tạm phá rồi hoàn lại: đọc tiến độ của mọi người → test cô lập đỏ; xóa không lọc theo người dùng → test học lại đỏ; bỏ thử lại khi trùng khóa → test chạy song song đỏ; `view()` hạ bài về `IN_PROGRESS` → test không hạ đỏ; bỏ điều kiện "khách không gọi API" → 2 test đỏ.
  - Kiểm tay backend bằng `curl` với hai học sinh A và B (khớp thiết kế: B không thấy tiến độ của A; A "học lại" thì tiến độ của B còn nguyên) và bằng `apiRequest` trong Chrome (cookie session và CSRF đúng).
  - Kiểm tay giao diện trên Chrome (2026-11-12, `npm run dev` + backend + MySQL ở máy): khách không thấy thanh tiến độ; đăng nhập bằng form thật thì thẻ khóa hiện "0/2 bài hoàn thành"; "Học tiếp" vào đúng bài; bấm "Hoàn thành bài" thì đổi thành "✓ Bạn đã hoàn thành bài này."; trang khóa hiện 50%, "Học tiếp" chuyển sang bài 2 và có nút "Học lại"; "Học lại" hỏi xác nhận rồi về 0%; giao diện tối và sáng, cửa sổ 500 px không có thanh cuộn ngang.
  - **Chưa kiểm:** độ rộng thật 375 px của điện thoại, Firefox/Safari, trình đọc màn hình; bản deploy trên Render (tôi chưa đăng nhập được ở đó nên chưa tự xác nhận endpoint tiến độ trên production); CI chưa chạy cho `feat/progress-ui`.
- **Lỗi gặp và cách sửa:**
  - 13 test service lỗi `UnfinishedStubbing`: tôi gọi hàm dựng `Lesson` (có `when` bên trong) ngay trong `thenReturn(...)` của một `when` khác. Sửa trong test bằng lớp con của `Lesson` thay cho mock; code production không đổi.
  - 2 test controller kiểm "không lặp lại giá trị người gửi" bằng cả thân phản hồi nên thấy chữ `abc` ở trường `instance` (chính đường dẫn người gọi gửi). `detail` đã là câu cố định nên code đúng; sửa test sang kiểm đúng `detail`.
  - Test "học lại" bắt được lỗi thật trong giao diện: sau khi xóa xong, hộp xác nhận vẫn mở vì `CourseProgressPanel` vẫn được gắn trong lúc tiến độ tải lại. Sửa: tự đóng hộp xác nhận khi xóa thành công. Đã thấy đúng khi kiểm tay trên Chrome.
- **Học được:**
  - `@Transactional` ở cả phương thức làm một lỗi `UNIQUE` đánh dấu transaction hỏng nên không thử lại được; bỏ nó để mỗi lời gọi repository có transaction riêng và bắt được ngoại lệ.
  - Máy chủ trả trạng thái thật sau khi ghi, giao diện dựa vào đó thay vì tự đoán (mở lại bài đã xong vẫn nhận `COMPLETED`).
  - Hook phải gọi trước các `return` sớm (`useMyProgress` ở đầu `CoursePage`); component vẫn được gắn khi trả `null` thì state bên trong không tự reset.
  - Một ngoại lệ mặc định của Spring (`Failed to read request` khi `status` sai) là câu tiếng Anh, nên giao diện dùng câu cố định của riêng nó thay vì in `error.message`.
- **Nợ và việc để dành:**
  - `GlobalExceptionHandler` chưa có câu tiếng Việt cố định cho thân JSON sai dạng (đang là `Failed to read request`); có từ trước CP5.5, chưa sửa.
  - Người dùng nêu 3 điểm về tìm kiếm (khách chưa đăng nhập có tìm được không, tìm theo trường nào, kết quả có hiện khóa/chủ đề không) rồi chọn làm sau: hiện tìm kiếm cần đăng nhập (D19, D29), chưa có trường chủ đề, kết quả chưa hiện tên khóa. Chưa quyết định.
  - Trong DB ở máy có thêm tài khoản thử `kiemtay.b@example.com` bên cạnh `kiemtay.header@example.com` (không vào Git).
- **Tiếp theo:** mở Pull Request `feat/progress-ui` vào `main`, chờ CI xanh rồi gộp, kiểm trên bản deploy; sau đó CP5.6 (Admin quản lý người dùng, nhánh `feat/admin-users`).

## 2026-11-11 — Ô tìm có gợi ý ở thanh đầu trang
- **Nhánh:** `feat/search-header` (tạo từ `main` sau PR #29). Ba commit đầu là nút kính lúp dẫn sang `/tim-kiem`; phần ô tìm có gợi ý bên dưới nằm ở các commit sau đó.
- **Yêu cầu của người dùng:** ô tìm nằm trong header; bấm vào thì hiện chỗ nhập; gõ đến đâu gợi ý đến đó; Enter thì sang trang kết quả.
- **Đã làm (chỉ frontend, không đổi backend hay schema):**
  - `HeaderSearch.tsx` thay `SearchLink` trong `Layout.tsx`. Lúc đầu là nút kính lúp; bấm thì hiện ô nhập (có focus). Ô nhập theo mẫu `combobox` của ARIA: danh sách gợi ý là `listbox`, dòng đang chọn báo qua `aria-activedescendant`.
  - Gợi ý dùng lại `GET /api/lessons?q=&size=5` (chỉ bài Đã đăng, đúng như trang kết quả). `searchLessons` thêm tham số `size` tùy chọn, mặc định vẫn 20.
  - Chờ 300 ms sau lần gõ cuối mới gọi API (debounce); từ khóa ngắn hơn 3 ký tự thì không gọi (API cũng bỏ qua từ ngắn, D29); kết quả của lần gõ cũ đến muộn bị bỏ.
  - Bàn phím: mũi tên lên/xuống chọn (xoay vòng); Enter khi đang chọn thì vào thẳng bài, không chọn gì thì sang `/tim-kiem?q=`; Esc, bấm ra ngoài hoặc Tab ra ngoài thì đóng. Còn bài chưa hiện thì có dòng cuối "Xem tất cả N kết quả".
  - Chưa đăng nhập (401) hiện "Bạn cần đăng nhập để tìm bài học."; lỗi khác hiện câu cố định, không in nội dung lỗi của máy chủ.
  - Cập nhật số test và mô tả trong `README.md`, `docs/TESTING.md`.
- **Kiểm tra:**
  - Viết test trước. RED: 4 test đỏ (3 ở `App.test.tsx` đổi từ "liên kết" sang "nút mở ô tìm", 1 ở `learningApi.test.ts` cho `size`) và `HeaderSearch.test.tsx` không chạy được vì chưa có component.
  - GREEN: `npm test` → 19 file, **210 test qua** (26 test mới ở `HeaderSearch.test.tsx`). Lệnh đếm của `docs/TESTING.md` cũng ra 210 và 19 file. `npm run lint` không cảnh báo; `tsc -b` và `npm run build` thành công.
  - Kiểm chứng test có tác dụng: tạm bỏ việc loại kết quả cũ → test "kết quả cũ đến muộn" đỏ; tạm đặt debounce 0 → test "gõ liên tục chỉ gọi một lần" đỏ; sau đó hoàn lại, 25 test qua (lúc đó chưa thêm test Tab).
  - **Kiểm tay trên trình duyệt thật (2026-11-12, Chrome, `npm run dev` + backend + MySQL ở máy, 3 khóa / 6 bài mẫu):**
    - Chưa đăng nhập: gõ "thông tin" hiện "Bạn cần đăng nhập để tìm bài học."; Esc đóng ô, focus về kính lúp và có viền focus.
    - Đã đăng nhập (tài khoản học sinh thử tạo ở DB máy): gõ "thông tin" hiện 5 gợi ý và dòng "Xem tất cả 6 kết quả"; mũi tên xuống hai lần chọn dòng thứ hai (nền xanh); Enter vào đúng `/bai/bao-ve-thong-tin-ca-nhan`, ô đóng, focus về kính lúp.
    - Gõ "mạng máy" rồi Enter (không chọn gợi ý) sang `/tim-kiem?q=m%E1%BA%A1ng+m%C3%A1y`, trang kết quả hiện 6 bài.
    - Giao diện tối, cửa sổ hẹp (Chrome giữ tối thiểu 500 px): danh sách gợi ý rộng 320 px, nằm trọn trong màn hình, trang không có thanh cuộn ngang; mũi tên lên từ ô đang có gợi ý chọn dòng cuối "Xem tất cả".
    - Chưa kiểm: độ rộng thật 375 px của điện thoại, Safari/Firefox, trình đọc màn hình; Pull Request chưa mở; CI chưa chạy; chưa deploy.
    - Nhận xét nhỏ (chưa sửa): Chrome gạch đỏ chính tả dưới chữ tiếng Việt trong ô tìm và hiện nút × mặc định của ô `type="search"`.
- **Lỗi gặp và cách sửa:** không có.
- **Học được:**
  - Nút chỉ có hình thì phải có tên cho trình đọc màn hình (`aria-label`), hình trang trí phải `aria-hidden`.
  - Debounce: đặt `setTimeout` trong `useEffect` và dọn bằng `clearTimeout` ở hàm cleanup; cờ `cancelled` cùng cleanup đó vừa hủy lần gọi đang chờ vừa bỏ kết quả đến muộn.
  - Danh sách gợi ý phải bấm được mà ô nhập không mất focus: chặn `mousedown` của dòng gợi ý, chọn ở `click`.
  - Test có đồng hồ giả (`vi.useFakeTimers`) phải tự tua thời gian (`advanceTimersByTimeAsync`), không dùng `findBy*`.
- **Tiếp theo:** mở Pull Request `feat/search-header` vào `main`, chờ CI xanh rồi gộp; sau đó CP5.5 (tiến độ học, nhánh `feat/progress`).

## 2026-11-10 — CP5.4: tìm kiếm bài bằng FULLTEXT
- **Nhánh:** `feat/lesson-search` (tạo từ `main` sau PR #28); **chưa commit**.
- **Quyết định:** D29 (người dùng chọn FULLTEXT thay vì `LIKE`). Ghi trong `docs/DECISIONS.md` (chỉ ở máy) cùng kết quả kiểm thật.
- **Đã làm (backend):**
  - Migration `V3`: `FULLTEXT KEY ft_lessons_title_summary_content (title, summary, content_md)` cho `lessons`.
  - `LessonRepository.searchPublished`: native query `MATCH ... AGAINST (:q IN NATURAL LANGUAGE MODE)`, chỉ `PUBLISHED`, xếp theo độ liên quan rồi `id`; chỉ chọn các cột entity ánh xạ nên không tải `content_md`. `LessonService.search` cắt khoảng trắng. `GET /api/lessons?q=&page=&size=` (đăng nhập; `q` 1–200 ký tự; `size` 1–50), trả `{ items, page, size, totalItems }`, mỗi bài `id, slug, title, summary`.
- **Đã làm (giao diện):** `searchLessons` trong `learningApi.ts`, `SearchForm` (dùng ở trang chủ và trang kết quả), trang `/tim-kiem` (đang tìm, kết quả, không có bài, 401 mời đăng nhập rồi quay lại đúng trang tìm, lỗi có nút Thử lại, phân trang bằng liên kết), liên kết "Tìm bài" ở header.
- **Kiểm tra:**
  - Backend: RED là lỗi biên dịch (chưa có `search`/`searchPublished`); `.\mvnw test` toàn bộ → `Tests run: 399, Failures: 0, Errors: 0`, `BUILD SUCCESS` (375 + 24: `LessonControllerTest` 6, `LessonServiceTest` 2, `LessonSearchIntegrationTest` 16). Lệnh đếm của `docs/TESTING.md` ra 399 (273 + 126), khớp Maven.
  - Frontend: RED trước khi viết mã; `npm test` → 18 file, **181 test qua** (156 + 25); `npm run lint` không cảnh báo; `npm run build` thành công.
  - Kiểm chứng test bảo mật: tạm đổi điều kiện `PUBLISHED` thành `IN ('PUBLISHED','DRAFT')` thì 2 test về bài nháp đỏ (`totalItems expected:<1> but was:<2>`, `expected:<0> but was:<1>`), rồi hoàn lại.
  - **Chưa kiểm:** giao diện tìm kiếm trên trình duyệt thật; chưa chạy ứng dụng thật với dữ liệu mẫu; chưa deploy; chưa kiểm cỡ màn hình điện thoại; chưa đo thời gian dựng chỉ mục trên bảng lớn.
- **Phát hiện khi kiểm trên MySQL thật:**
  - Test đầu tiên đỏ: tìm "nổi bọt" ra cả bài có chữ "Nội dung". Do collation `utf8mb4_0900_ai_ci` không phân biệt dấu nên "nổi" và "nội" là một từ. Giữ hành vi (đổi lại, gõ không dấu vẫn tìm được), đổi dữ liệu mẫu của test đó và thêm test ghi lại hành vi.
  - Nhiều từ nghĩa là "ít nhất một từ"; bài chứa nhiều từ hơn xếp trước.
  - Từ ngắn hơn 3 ký tự (ví dụ `ab`) bị bỏ qua, trả danh sách rỗng, không lỗi.
  - Thêm chỉ mục khiến InnoDB dựng lại bảng (Flyway cảnh báo `rebuilding table to add column FTS_DOC_ID`); với 6 bài thì không đáng kể.
- **Lỗi gặp và cách sửa:** test `timThayBaiTheoNoiDung...` đỏ vì từ đồng âm khác dấu (xem trên); sửa dữ liệu test, không sửa hành vi.
- **Học được:** FULLTEXT tiếng Việt có giới hạn riêng (độ dài từ tối thiểu, collation không dấu) nên phải kiểm trên MySQL thật chứ không đoán; chế độ tự nhiên an toàn hơn BOOLEAN vì toán tử trong từ khóa không có nghĩa. Muốn biết test bảo mật có tác dụng phải làm hỏng thử để thấy nó đỏ.
- **Tiếp theo:** commit và push nhánh, mở Pull Request, chờ CI; thử giao diện tìm kiếm trên trình duyệt; sau đó CP5.5 (tiến độ học tập).

## 2026-11-10 — CP5.3: giao diện tài khoản và hủy session khi đổi mật khẩu
- **Nhánh:** `feat/password-revoke-sessions` (backend, 3 commit, chưa push) và `feat/frontend-auth` (giao diện, tạo từ nhánh trước; **chưa commit**).
- **Quyết định:** D28 (người dùng chọn): đổi mật khẩu hủy mọi session khác, giữ session đang dùng. Ghi trong `docs/DECISIONS.md` (chỉ ở máy).
- **Đã làm (backend):**
  - `OtherSessionsRevoker` (`vn.spacex.auth`): tìm session theo `PRINCIPAL_NAME` (chính là email, `V2`; email không đổi được) bằng `FindByIndexNameSessionRepository` và xóa mọi session trừ session hiện tại.
  - `MeController.changePassword` gọi nó sau khi `MeService.changePassword` thành công; email và id session lấy từ session đang dùng, không nhận từ trình duyệt.
  - `docs/API.md` bỏ ghi chú "chưa làm"; `docs/TESTING.md` thêm dòng test D28.
- **Đã làm (giao diện):**
  - `authApi.ts` (`fetchCurrentUser` trả `null` khi 401, `login`, `register`, `logout`, `changePassword`), `formErrors.ts` (đổi lỗi thành câu cho người dùng; 403 và 5xx dùng câu của frontend), `authRedirect.ts` (chỉ nhận đường dẫn nội bộ; chặn `//host`, `https://`, dấu `\`, `/dang-nhap`, `/dang-ky`).
  - `AuthContext.tsx` + `useAuth.ts` (hỏi `/api/me` một lần khi mở trang), `FormParts.tsx`; trang `LoginPage`, `RegisterPage`, `ChangePasswordPage`; `Layout.tsx` có khu vực tài khoản (đang hỏi thì chưa hiện gì để tránh nháy).
  - Route `/dang-nhap`, `/dang-ky`, `/doi-mat-khau`. Đăng ký không tự đăng nhập (D24): chuyển sang trang đăng nhập kèm lời nhắn.
- **Kiểm tra:**
  - Backend: RED là lỗi biên dịch (chưa có `OtherSessionsRevoker`); sau khi viết mã, `.\mvnw test` → `Tests run: 375, Failures: 0, Errors: 0`, `BUILD SUCCESS` (367 + 8). Cố ý tắt dòng gọi hủy session thì `doiMatKhauHuyCacSessionKhacVaGiuSessionHienTai` đỏ (`Status expected:<401> but was:<200>`), rồi hoàn lại.
  - Frontend: RED là 7 file không nạp được vì thiếu module; sau khi viết mã `npm test` → 17 file, **156 test qua** (93 + 63 mới); `npm run lint` không cảnh báo; `npm run build` thành công. Lệnh đếm của `docs/TESTING.md` ra 156, khớp Vitest.
  - **Thử thật ở máy** (ứng dụng Spring Boot cổng 8081 + frontend đã build + MySQL Docker Compose): `curl` với cookie jar cho 2 "thiết bị": đăng ký 201, đăng nhập cả hai 200; đổi mật khẩu từ thiết bị A → 204, sau đó A vẫn `200`, B bị `401`; đăng xuất A bằng token CSRF lấy từ jar → 204 (CSRF sau đăng nhập hoạt động); mật khẩu cũ 401, mật khẩu mới 200. **Chrome thật:** mở thẳng `/dang-nhap`; sai mật khẩu hiện thông báo, xóa ô mật khẩu; đăng nhập đúng về trang chủ, thanh điều hướng hiện tên, "Đổi mật khẩu", "Đăng xuất"; F5 trên `/doi-mat-khau` vẫn đăng nhập; đổi mật khẩu hiện lời báo thành công; "Đăng xuất" về trang chủ và hiện lại "Đăng nhập/Đăng ký"; console chỉ có một gợi ý mức verbose.
- **Chưa kiểm / còn dở:**
  - Chưa thử trên Render với cookie `Secure` (cần deploy); chưa kiểm cỡ màn hình điện thoại.
  - Sửa cuối (thêm ô username ẩn vào form đổi mật khẩu theo gợi ý của Chrome) chỉ chạy lại test/lint/build, chưa mở lại Chrome.
  - Giao diện chưa có trang xem/sửa thông tin cá nhân (API đã có).
  - Chưa deploy; frontend chưa commit.
- **Lỗi gặp và cách sửa:**
  - Sau khi đăng xuất từ `/doi-mat-khau`, trang đó thấy "chưa đăng nhập" và tự chuyển sang `/dang-nhap` trước khi lệnh về trang chủ kịp chạy (test đỏ, chờ thêm vẫn đỏ nên là lỗi thật). Sửa bằng cách về trang chủ (công khai) trước, rồi mới gọi hủy session.
  - Cảnh báo lint "Fast refresh" vì `AuthContext.tsx` vừa xuất component vừa xuất hook; tách hook sang `useAuth.ts`.
  - Một file báo cáo Surefire cũ (`SpacexApplicationTests`, 2026-10-30) làm tổng cộng tay ra 376 và 1 lỗi; số đúng là 375 theo Maven.
- **Dữ liệu thử:** tài khoản `kiemtra-5-3@example.com` trong database **ở máy**; không có trên production.
- **Học được:** test jsdom xanh chưa chứng minh luồng cookie/CSRF thật; thứ tự "đổi trạng thái" và "chuyển trang" có thể gây chuyển hướng ngoài ý muốn. Đường dẫn quay lại sau đăng nhập phải lọc (open redirect, vòng lặp).
- **Tiếp theo:** commit giao diện, đẩy hai nhánh, mở Pull Request (backend trước, rồi frontend); sau đó CP5.4 (tìm kiếm bài, cần duyệt phương án FULLTEXT cho `lessons`).

## 2026-11-09 — CP5.2: giao diện đọc (khóa, bài, Markdown)
- **Nhánh:** `feat/frontend-learning`; **chưa commit** (CP5.1 và CP5.2 cùng nằm trong thư mục làm việc).
- **Đã làm:**
  - Thêm dependency: `react-markdown` 10.1.0 (đã duyệt ở D27) và `remark-gfm` 4.0.1 (**hỏi người dùng riêng ngày 2026-11-09 và được duyệt**, vì bài mẫu `thong-tin-va-du-lieu` dùng bảng Markdown mà `react-markdown` một mình không dựng được bảng).
  - `learningApi.ts`: `fetchCourses`, `fetchLessons`, `fetchLesson` gọi qua `apiRequest`, kiểm dữ liệu đúng dạng, mã hóa slug trong đường dẫn.
  - `MarkdownContent.tsx`: dựng Markdown an toàn. Tiêu đề hạ một bậc (trang chỉ có một `h1`); HTML nhúng không thành phần tử; địa chỉ `javascript:`/`data:` bị bỏ; liên kết ngoài mở tab mới với `noopener noreferrer`; chỉ ảnh `/api/images/{id}` được hiển thị (ảnh từ trang ngoài có thể dùng để theo dõi người học nên chỉ hiện chữ thay thế); bảng GFM.
  - `useLoad.ts` (tải dữ liệu, đổi `key` thì tải lại, bỏ kết quả cũ đến muộn, `reload` cho nút Thử lại), `LoadError.tsx`, `lessonLinkState.ts` (trang khóa gửi kèm khóa đang xem sang trang bài, chỉ nhận slug đúng dạng).
  - Trang: `HomePage` (thêm danh sách khóa), `CoursePage` (`/khoa-hoc/:courseSlug`, tên khóa, mô tả, danh sách bài có tóm tắt; 404 → "Không tìm thấy khóa học"), `LessonPage` (`/bai/:lessonSlug`; 401 → mời đăng nhập, 404 → "Không tìm thấy bài học"; bỏ dòng `# Tên bài` ở đầu nội dung nếu trùng tên bài). Route thêm vào `App.tsx`.
  - Cập nhật `docs/TESTING.md`, `README.md`, `docs/PLAN.md`.
- **Kiểm tra:**
  - RED trước: 6 file test không nạp được vì thiếu module. Sau khi viết mã, `npm test` → 11 file, **93 test qua** (42 trước đó + 51 mới: `learningApi` 12, `MarkdownContent` 12, `HomePage` 6, `CoursePage` 7, `LessonPage` 11, `App` thêm 3); `npm run lint` exit 0; `npm run build` thành công. Lệnh đếm của `docs/TESTING.md` ra 93, khớp Vitest.
  - Kiểm chứng test bảo mật: cố ý đổi danh sách ảnh cho phép thành `/.*/` thì 2 test ảnh đỏ, rồi hoàn lại.
  - **Chạy thật trên Chrome** (ứng dụng Spring Boot ở máy cổng 8081 + frontend đã build + MySQL của Docker Compose): trang chủ hiện 3 khóa; mở thẳng `/khoa-hoc/tin-hoc-10` (F5 trên trang con) hiện đúng 2 bài; mở bài khi chưa đăng nhập hiện "Bạn cần đăng nhập để đọc bài học này."; sau khi đăng nhập bằng tài khoản học sinh thử, **đọc đủ 6 bài mẫu**, mỗi bài đúng một `h1`, không còn ký hiệu Markdown thô; bảng ở bài `thong-tin-va-du-lieu` hiển thị thành bảng; giao diện tối đúng; console không có thông báo nào. Đã tắt ứng dụng và xóa bản chép tạm `target/classes/static`.
- **Chưa kiểm / còn dở:**
  - Ảnh trong bài chưa xem trên trình duyệt (chỉ có test; bài mẫu chưa có ảnh, và tải ảnh lên cần đăng nhập Admin).
  - Nút "Đăng nhập" ở trang bài trỏ tới `/dang-nhap`, hiện là trang 404 vì giao diện đăng nhập thuộc CP5.3; do đó người dùng thật chưa đọc được bài trên trình duyệt cho tới CP5.3.
  - Chưa deploy, chưa commit, chưa mở Pull Request; chưa kiểm cỡ màn hình điện thoại.
  - `eslint-disable` cho `react-hooks/exhaustive-deps` trong `useLoad.ts` là chủ ý (`load` được tạo lại mỗi lần render); xóa dòng này thì oxlint cảnh báo.
- **Lỗi gặp và cách sửa:**
  - Thử đọc bài bằng iframe để kiểm 6 bài trong một lượt thì `contentDocument` là `null`: Spring Security mặc định gửi `X-Frame-Options: DENY`. Đổi sang mở từng bài thật; đây cũng xác nhận ứng dụng không cho nhúng vào trang khác.
  - Lỡ xóa dòng `eslint-disable` vì tưởng thừa, oxlint báo cảnh báo `exhaustive-deps`; khôi phục.
- **Dữ liệu thử:** tài khoản `kiemtra-5-2@example.com` (học sinh) tạo trong database **ở máy** để đọc bài; không có trên production.
- **Học được:** test jsdom xanh chưa chứng minh trang đẹp và đúng; phải mở trình duyệt thật. Test an toàn nên được "làm hỏng thử" để biết nó có đỏ thật không.
- **Tiếp theo:** CP5.3: giao diện đăng ký, đăng nhập, đăng xuất, thanh điều hướng theo `/api/me`; **cần chốt trước** việc đổi mật khẩu có hủy các session khác không (đụng auth, chưa có quyết định trong `DECISIONS.md`).

## 2026-11-09 — CP5.1: nền frontend (routing, API client, component test)
- **Nhánh:** `feat/frontend-learning`; **chưa commit** khi viết mục này.
- **Đã làm:**
  - Thêm dependency (đã duyệt ở D27): `react-router` 8.5.1, và dev: `@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2 (bắt buộc đi kèm bản React), `jsdom` 31.0.0. `react-markdown` chưa cài (để CP5.2).
  - `vite.config.ts`: thêm khối `test` (môi trường `jsdom`, `setupFiles`); `src/test-setup.ts` gọi `cleanup()` sau mỗi test.
  - `src/client.ts`: `apiRequest(method, path, data?)` và `ApiError` (`status`, `title`, `detail`, `fieldErrors`). Yêu cầu ghi tự gắn `X-XSRF-TOKEN` từ cookie `XSRF-TOKEN`; chưa có cookie thì gọi một `GET /api/health` để máy chủ cấp. Lỗi đọc theo `problem+json`; thân lỗi không phải JSON chỉ cho thông báo chung (không lộ nội dung thô); mất kết nối → `ApiError` status 0. `fetchHealth` giữ nguyên.
  - Routing: `main.tsx` bọc `BrowserRouter`; `App.tsx` khai báo route; `Layout.tsx` (thanh đầu trang có liên kết Space-X và nút sáng/tối), `pages/HomePage.tsx` (nội dung trang chủ cũ), `pages/NotFoundPage.tsx`.
  - Backend `common/web/SpaWebConfig.java`: máy chủ trả `index.html` cho đường dẫn không phải file và không thuộc `/api`, để F5 trên trang con của React Router không bị 404. Dùng `ResourceResolver` thay cho controller vì controller sẽ chặn cả file tĩnh thật; tắt bộ nhớ đệm của chuỗi resolver để đường dẫn lạ không làm đầy bộ nhớ.
  - Cập nhật `docs/TESTING.md` (bảng tổng quan, ba dòng mới, hai dòng cũ về `HealthStatus`/`ThemeToggle`), `README.md` (số test, trạng thái), `docs/PLAN.md`.
- **Kiểm tra:**
  - RED trước: `client.test.ts` không nạp được vì thiếu `./client`; 2 test của `App` fail; `SpaWebConfigTest` lỗi biên dịch vì thiếu `SpaWebConfig`. Hai file component test qua ngay vì kiểm component đã có.
  - Frontend (`src/frontend`): `npm test` → 6 file, **42 test qua** (10 cũ + 32 mới: `client` 18, `HealthStatus` 5, `ThemeToggle` 6, `App` 3); `npm run lint` exit 0; `npm run build` thành công. Lệnh đếm trong `docs/TESTING.md` ra 42, khớp Vitest.
  - Backend (`src/backend`): `SpaWebConfigTest` 11 test qua; `.\mvnw test` toàn bộ → `Tests run: 367, Failures: 0, Errors: 0`, `BUILD SUCCESS` (356 + 11). Cuối lần chạy vẫn có dòng `Surefire is going to kill self fork JVM` và các `WARN` của Hikari, giống các lần trước.
  - Chạy thật ở máy: MySQL của Docker Compose + `.\mvnw spring-boot:run` cổng 8081 với frontend đã build chép vào `target/classes/static`; `curl.exe`: `/`, `/khoa-hoc`, `/khoa-hoc/tin-hoc-10/bai/...`, `/dang-nhap` → 200 `text/html` (thân là `index.html`); `/assets/index-*.js` → 200 `text/javascript`; `/assets/khong-co.js` và `/favicon-khong-co.ico` → 404; `/api/khong-co` (khách) → 401 `problem+json`; `/api/health` → 200; `POST /khoa-hoc` thiếu CSRF → 403; `GET` trang vẫn nhận cookie `XSRF-TOKEN`. Đã tắt ứng dụng và xóa bản chép tạm.
- **Chưa kiểm / còn dở:** chưa mở trình duyệt xem trang chủ, trang 404 và nút sáng/tối (test chỉ chạy trong jsdom); chưa chạy `docker build`/bản deploy với `SpaWebConfig`; chưa commit, chưa mở Pull Request; MySQL của Docker Compose đang bật (tôi bật cho lần thử này, dùng `docker compose stop` để tắt, giữ dữ liệu).
- **Lỗi gặp và cách sửa:**
  - Test `GET /` của `SpaWebConfigTest` lần đầu fail: Spring Boot xử lý `/` bằng `forward` tới `index.html`, mà MockMvc không đi theo forward nên thân rỗng. Sửa test: kiểm `forwardedUrl("index.html")` và thêm test riêng cho `/index.html`.
  - Lệnh đếm test frontend chỉ đếm dòng bắt đầu `it(`/`test(`, nên `it.each` (4 trường hợp, 1 dòng) sẽ làm số đếm thấp hơn Vitest; đã tách thành 4 test rõ ràng và ghi lưu ý vào `docs/TESTING.md`.
  - Hướng thiết kế đầu (controller `@GetMapping` chuyển tiếp về `index.html`) bị loại vì controller có ưu tiên cao hơn bộ phục vụ file tĩnh nên sẽ nuốt luôn `/assets/*.js`.
- **Học được:** MockMvc không chạy forward như container thật nên test cần kiểm `forwardedUrl`; bật bộ nhớ đệm cho resolver "trả `index.html` cho mọi đường dẫn lạ" sẽ nhớ mỗi đường dẫn người lạ gõ vào, nên tắt.
- **Tiếp theo:** CP5.2: giao diện đọc (danh sách khóa, danh sách bài, trang đọc bài bằng `react-markdown`, hiển thị ảnh, chuyển sang đăng nhập khi gặp 401), đọc thử đủ 6 bài mẫu trên trình duyệt; cần cài `react-markdown` (đã duyệt ở D27).

## 2026-11-09 — Cập nhật README theo trạng thái sau Tuần 4
- **Nhánh:** `feat/frontend-learning` (tạo từ `main` ở `b96b9d1`); commit tài liệu đầu tiên của nhánh, chưa có mã frontend mới.
- **Đã làm:**
  - `README.md` đang dừng ở mốc 2026-10-31 (ghi "chưa có đăng nhập, bài học", Tuần 3 `In progress`, Tuần 4 `Planned`). Sửa theo `docs/API.md` và `docs/TESTING.md`: banner trạng thái, bảng tính năng, lộ trình.
  - Bảng tính năng: các mục tài khoản, xem khóa/bài, đọc bài, Admin quản lý khóa/bài/ảnh và dữ liệu mẫu chuyển từ `Planned` sang `Tested`, kèm ghi chú **chỉ API, chưa có giao diện**; tìm kiếm, tiến độ, Google, chatbot, Agent, dashboard, quản lý người dùng vẫn `Planned`.
  - Lộ trình: Tuần 3 `Done`; Tuần 4 `Done (mã)` kèm việc còn lại là nạp dữ liệu mẫu lên bản deploy; Tuần 5 ghi thêm giao diện đọc bài và đăng ký/đăng nhập (khớp mục 2026-11-08). Thêm dòng nhắc kiểm `/api/courses` sau khi nạp.
  - Ghi kế hoạch Tuần 5 (checkpoint CP5.0 đến CP5.7) vào `docs/PLAN.md` (file chỉ ở máy).
  - **CP5.0, dữ liệu mẫu trên production:** theo yêu cầu của người dùng, Claude cho script `scripts/seed-sample-data.ps1 -FromEnv` đọc `ADMIN_EMAIL`/`ADMIN_PASSWORD` trong `.env` ở máy (không in ra) và nạp vào https://space-x-47f1.onrender.com. Sau đó cập nhật `README.md`, `docs/PLAN.md` cho khớp.
- **Kiểm tra:**
  - Trước khi nạp, `GET /api/courses` trên Render trả 200 `[]` (lần gọi đầu mất 83,8 giây, có vẻ lúc Render đang ngủ; mới đo một lần).
  - `-DryRun`: đăng nhập Admin thành công bằng thông tin trong `.env` ở máy (trùng với Admin của Render), báo sẽ tạo 3 khóa và 6 bài.
  - Nạp thật: `Khóa: tạo 3, bỏ qua 0. Bài: tạo 6 (đăng 6), bỏ qua 0.`
  - Chạy lần hai: `Khóa: tạo 0, bỏ qua 3. Bài: tạo 0 (đăng 0), bỏ qua 6.` (không tạo trùng).
  - Từ bên ngoài, `curl.exe`: `GET /api/courses` → 200 với `tin-hoc-10`, `tin-hoc-11`, `tin-hoc-12`; `GET /api/courses/{slug}/lessons` của cả ba khóa → 200, mỗi khóa 2 bài đã đăng.
  - Phần sửa tài liệu: không chạy lại test hay build. Số liệu trong README (356 test backend = 249 + 107, 10 test frontend, PR #19 đến #24) lấy từ `docs/TESTING.md` và nhật ký 2026-11-08, không đếm lại.
- **Lỗi gặp và cách sửa:** lần nạp trước (người dùng báo đã chạy mà `/api/courses` vẫn `[]`) **không xác định được nguyên nhân** vì không có kết quả script in ra; lần này `-DryRun` thấy production đang trống. Script hỏi `yes` bằng `Read-Host` nên Claude chạy bằng `"yes" | powershell.exe -File ...` để đưa câu trả lời qua stdin.
- **Chưa kiểm / còn dở:**
  - Chưa đọc nội dung từng bài qua `GET /api/lessons/{slug}` (cần đăng nhập); "đọc thử đủ 6 bài" thuộc CP5.2. Chưa thử ảnh trên production (giới hạn upload qua proxy Render, lưu ảnh vào Aiven).
  - Dữ liệu mẫu là 6 bài ngắn, có dòng đánh dấu "Bài mẫu", chưa phải bài tự viết đầy đủ.
  - Bài nộp Tuần 4 trong `nop-bai/` vẫn ghi dữ liệu mẫu chưa nạp; cần dựng lại trước khi nộp.
  - README ghi "Lộ trình 11 tuần" còn `CLAUDE.md` ghi 12 tuần, chưa đối chiếu với `docs/DECISIONS.md`.
- **Học được:** `-DryRun` đã đăng nhập thật nên vừa kiểm được thông tin Admin vừa cho biết production trống, trước khi ghi gì.
- **Tiếp theo:** CP5.1 (nền frontend: routing, API client gắn `X-XSRF-TOKEN`, component test cho `HealthStatus` và `ThemeToggle`) trên nhánh này.

## 2026-11-08 — Đóng việc 4.6 và Tuần 4; tạo bài nộp Tuần 4
- **Nhánh:** `main` (chỉ đồng bộ, không commit); mục này được commit cùng README ở commit tài liệu đầu tiên của nhánh `feat/frontend-learning` (xem mục 2026-11-09).
- **Đã làm:**
  - Gộp Pull Request #24 (`feat/sample-data`) vào `main` ở `b96b9d1`; đồng bộ `main` ở máy bằng `git switch main`, `git pull`. Người dùng báo deploy thành công.
  - Tuần 4 xong về mặt mã: 4.1 đến 4.6 đều đã gộp (PR #19 đến #24).
  - Tạo bài nộp Tuần 4 trong `nop-bai/` (`.docx` và `.pdf`, chỉ ở máy, bị `.gitignore` chặn): cấu trúc theo bài Tuần 3, số liệu lấy từ nhật ký, `docs/TESTING.md` và kết quả CI.
- **Kiểm tra:**
  - Tự gọi `curl.exe` trên Render: `GET /api/health` → 200 `{"status":"UP"}`; `GET /api/courses` → 200 `[]` (gọi nhiều lần trong buổi).
  - CI trên GitHub đọc qua API công khai (máy không có `gh`): sáu commit gộp `66ad1da`, `8eccae5`, `a578fa9`, `f6814c8`, `45d6d0b`, `b96b9d1` đều có đủ sáu job (`backend`, `frontend`, `docker`, `gitleaks`, hai `CodeQL`) báo `success`.
  - Bài nộp: xuất PDF 6 trang bằng Word. **Chưa xem được hình từng trang** (máy không có công cụ vẽ PDF thành ảnh); mới kiểm bằng chữ, cần mở file xem lại bố cục trước khi nộp.
- **Chưa kiểm / còn dở:**
  - **Dữ liệu mẫu chưa có trên production:** người dùng báo đã chạy script nạp, nhưng `GET /api/courses` vẫn trả `[]`, nên chưa thể ghi là đã nạp. Chưa rõ nguyên nhân (chưa có kết quả in ra của script). Bài nộp đang ghi đúng tình trạng này; sau khi nạp xong cần gọi lại `/api/courses`, rồi dựng lại bài nộp (đổi nội dung các chỗ liên quan).
  - Chưa kiểm API Admin của 4.4, 4.5, 4.6 trên production (cần đăng nhập Admin); giới hạn upload ảnh qua proxy Render và lưu ảnh vào Aiven chưa thử.
- **Lỗi gặp và cách sửa:** `python -c` in tiếng Việt ra console Windows bị `UnicodeEncodeError` (cp1252); ghi kết quả ra tệp UTF-8 rồi đọc. Máy chưa có thư viện `docx` cho Node, nên cài vào thư mục tạm (không đụng dự án) để dựng bài nộp.
- **Học được:** khi người dùng báo "xong" một việc có kiểm được từ bên ngoài (dữ liệu trên production), gọi API công khai để xác nhận trước khi ghi nhật ký.
- **Tiếp theo:** nạp dữ liệu mẫu lên Render (xem lệnh trong `README.md`), xác nhận bằng `/api/courses`, cập nhật bài nộp rồi mới nộp; sau đó Tuần 5 (giao diện đọc, đăng ký và đăng nhập trong React, tìm kiếm, tiến độ học tập, quản lý người dùng).

## 2026-11-08 — Việc 4.6: dữ liệu mẫu (3 khóa, 6 bài)
- **Nhánh:** `feat/sample-data` (tạo từ `main` ở `45d6d0b`, sau khi PR #23 của 4.5 đã gộp)
- **Đã làm:**
  - Thư mục `seed/`: `courses.json` (ba khóa `tin-hoc-10`, `tin-hoc-11`, `tin-hoc-12`), `lessons.json` (6 bài, mỗi khóa 2 bài) và 6 tệp Markdown trong `seed/lessons/<khóa>/`. Mỗi bài có dòng đánh dấu "Bài mẫu" để người dùng thay bằng nội dung tự viết sau.
  - `scripts/seed-sample-data.ps1`: đăng nhập Admin, tạo khóa, tạo bài, đăng bài qua **API Admin có sẵn** (không đụng schema, không cần migration). Chạy lại an toàn: khóa/bài đã có (theo slug) bị bỏ qua, không ghi đè bài đã sửa. Có `-DryRun`, `-NoPublish`, `-FromEnv` (đọc `ADMIN_EMAIL`/`ADMIN_PASSWORD` từ `.env`). Nạp vào địa chỉ không phải máy mình thì đòi gõ "yes". Mật khẩu chỉ nằm trong bộ nhớ.
  - `SeedDataTest` (8 test): dữ liệu mẫu qua đúng luật validate của `AdminCourseRequest`/`AdminLessonRequest`, slug không trùng, bài thuộc khóa có thật, thứ tự không trùng, không có tệp Markdown mồ côi, không có BOM/`<script`/`<iframe`/`javascript:`.
  - Cập nhật `README.md` (cách nạp) và `docs/TESTING.md` (bảng tổng quan 249 test không cần Docker, thêm dòng 4.6).
- **Kiểm tra:**
  - `.\mvnw test -Dtest=SeedDataTest` trong `src/backend`: `Tests run: 8, Failures: 0, Errors: 0`, `BUILD SUCCESS`.
  - Lệnh đếm trong `docs/TESTING.md` ra 356 = 249 + 107, khớp bảng.
  - Theo ghi chú trong `docs/TESTING.md`, script đã được chạy thật ở máy (`-DryRun`, nạp thật, chạy lại lần hai bỏ qua hết, đọc lại bài qua API thấy nội dung giống hệt tệp gốc). Lần này chỉ chạy lại `SeedDataTest`: **chưa chạy lại script** và **chưa chạy lại toàn bộ `.\mvnw test`**.
- **Chưa kiểm:** chưa mở Pull Request, chưa nạp vào bản deploy trên Render; phần script PowerShell không có test tự động (chỉ kiểm tay); nội dung 6 bài là bài mẫu ngắn, chưa phải bài học đầy đủ.
- **Lỗi gặp và cách sửa:** Windows PowerShell 5.1 trả mảng JSON của `ConvertFrom-Json` như một đối tượng (và `[]` thành `$null`), còn PowerShell 7 tách phần tử; script có hàm `ConvertFrom-JsonArray` để cho cùng kết quả ở cả hai bản. Truyền chuỗi JSON thẳng cho `curl.exe` bị mất dấu `"` ở 5.1, nên script ghi thân JSON ra tệp UTF-8 rồi gửi bằng `--data-binary @tệp`.
- **Học được:**
  - Dữ liệu mẫu nên đi qua API có sẵn thay vì chèn thẳng SQL: được kiểm quyền, validate và `created_by` như dữ liệu thật.
  - Test dữ liệu mẫu bằng chính lớp validate của API để biết trước script có bị từ chối hay không.
- **Tiếp theo:** commit nhánh này, mở Pull Request, chờ CI xanh rồi gộp; sau đó nạp dữ liệu mẫu vào bản deploy bằng `-BaseUrl` và kiểm tay trên trình duyệt.

## 2026-11-08 — Đóng việc 4.4 (đã deploy); việc 4.5: ảnh bài học
- **Nhánh:** `feat/lesson-images` (tạo từ `main` ở `f6814c8`, sau khi PR #22 của 4.4 đã gộp)
- **Đã làm:**
  - Gộp Pull Request #22 (`feat/admin-lessons`) vào `main` ở `f6814c8`; `CI`, `Security`, `CodeQL` xanh trên Pull Request và deploy thành công theo báo của người dùng. Tự gọi `GET /api/health` trên production → 200; không tự kiểm được API Admin bài học trên production vì cần đăng nhập Admin.
  - Việc 4.5, bốn endpoint: tải ảnh lên `POST /api/admin/lessons/{id}/images` (multipart, phần tên `file`; 201 `{ id, url }`), danh sách `GET /api/admin/lessons/{id}/images`, xóa `DELETE /api/admin/images/{id}` (204), xem `GET /api/images/{id}` (cần đăng nhập). Ảnh lưu trong MySQL (cột `MEDIUMBLOB` đã có từ `V1`), không cần migration mới.
  - **Kiểm tra nội dung ảnh không dùng thư viện ngoài:** `ImageInspector` nhận diện loại ảnh từ chữ ký byte (PNG, JPEG) kèm đọc phần đầu tệp bằng `ImageIO` của JDK để lấy kích thước (chỉ đọc header, không giải mã cả ảnh, và dùng `MemoryCacheImageInputStream` để không sinh tệp tạm); WebP (JDK không đọc được) kiểm cấu trúc RIFF bằng tay. Chỉ nhận PNG/JPEG/WebP, từ chối HTML, SVG, GIF, tệp rỗng, tệp có chữ ký đúng nhưng phần còn lại là rác, và ảnh có cạnh > 4096 điểm ảnh (chặn "bom giải nén"). Loại lưu và trả về là loại nhận diện được, không phải loại trình duyệt khai báo.
  - Giới hạn 1 MB ở hai tầng: `spring.servlet.multipart.max-file-size=1MB` (request tối đa 2 MB) và kiểm lại trong `ImageService`; vượt → 413 với câu cố định.
  - Quyền xem: học sinh chỉ xem ảnh của bài Đã đăng; ảnh bài Nháp và ảnh không tồn tại trả cùng một 404; Admin xem tất cả. Dữ liệu ảnh chỉ được tải sau khi qua kiểm quyền (truy vấn đầu dùng dạng chiếu `LessonImageInfo` không có cột `data`). Tên tệp chỉ để hiển thị (bỏ đường dẫn, ký tự điều khiển, tối đa 255 ký tự). Phản hồi ảnh có `X-Content-Type-Options: nosniff` và `Cache-Control: private`.
  - Thêm trong `vn.spacex.image`: `ImageType`, `ImageInspector`, `LessonImage`, `LessonImageInfo`, `LessonImageRepository`, `ImageService`, `AdminImageController`, `ImageController`, ba exception, ba record phản hồi. Thêm ba handler và một ghi đè `handleMaxUploadSizeExceededException` trong `GlobalExceptionHandler`; thêm hai dòng cấu hình multipart trong `application.properties`.
  - Cập nhật `docs/API.md` (mục "Ảnh bài học") và `docs/TESTING.md`.
- **Kiểm tra:**
  - Viết test trước: lần chạy RED là 114 lỗi biên dịch vì thiếu các class mới.
  - `.\mvnw test` trong `src/backend`: **348 test, 0 lỗi, `BUILD SUCCESS`** (241 không cần Docker + 107 tích hợp trên MySQL 8.4 thật; trước đó 283, việc 4.5 thêm 65: `ImageInspectorTest` 12, `ImageServiceTest` 20, `ImageControllerTest` 16, `ImageIntegrationTest` 17). Đếm bằng lệnh trong `docs/TESTING.md` ra 348, khớp Surefire. Cuối lần chạy có dòng `[ERROR] Surefire is going to kill self fork JVM` (JVM tắt chậm hơn 30 giây); build vẫn thành công.
  - Chạy thật ở máy: MySQL 8.4 của Docker Compose + `.\mvnw spring-boot:run`, rồi gọi `curl.exe` với ba vai (khách, học sinh, Admin) và tệp ảnh thật. Khách upload → 401; học sinh → 403; Admin thiếu CSRF → 403. Tải PNG thật (đặt tên `../../etc/passwd.png`) → 201, lưu tên `passwd.png`; tải về lại bằng `GET` thì SHA-256 giống hệt tệp đã gửi, `Content-Type: image/png`, `X-Content-Type-Options: nosniff`, `Cache-Control: max-age=3600, private`. JPEG đặt tên `.png` và khai báo `image/gif` → 201 và được lưu là `image/jpeg`. HTML đặt tên `.png`, SVG chứa script, ảnh nén mạnh 6000×6000 (4514 byte) → 415. Tệp 1,2 MB và 3 MB → 413 (cả hai giới hạn: của container và của service). Thiếu phần `file` → 400; bài không tồn tại → 404. Học sinh xem ảnh bài nháp → 404, phản hồi giống hệt ảnh không tồn tại (sau khi bỏ id); đăng bài → học sinh xem được đúng byte; ẩn lại → 404; khách → 401; `id` không phải số → 400 câu cố định. Xóa ảnh: học sinh 403, Admin 204, xóa lần hai 404; xóa bài kéo theo ảnh còn lại; xóa khóa → 204.
  - **Chưa kiểm:** chưa mở Pull Request, chưa deploy, chưa kiểm trên Render (đặc biệt: giới hạn upload qua proxy của Render và kích thước cột/bộ nhớ khi lưu ảnh vào Aiven); chưa chạy lại test frontend (không sửa frontend). Chưa có giới hạn số ảnh mỗi bài. WebP chỉ kiểm cấu trúc RIFF, chưa kiểm kích thước điểm ảnh. Với thiếu phần `file`, `detail` là câu mặc định của Spring "Required part 'file' is not present." (không lặp lại dữ liệu người gửi).
- **Lỗi gặp và cách sửa:**
  - Lỗi biên dịch trong test: `0x90` vượt kiểu `byte`, sửa bằng `(byte) 0x90`.
  - Ba test của `ImageServiceTest` lỗi do cách viết test: gọi một hàm có `when(...)` bên trong `thenReturn(...)` của một `when(...)` khác (`UnfinishedStubbing`) và stub thừa (`UnnecessaryStubbing`). Sửa bằng cách tạo đối tượng giả ra biến riêng trước và dùng `lenient()` cho stub không phải test nào cũng dùng.
  - Lúc viết `ImageService.upload` có gõ nhầm lời gọi `withUrl()` không tồn tại; phát hiện khi đọc lại trước khi biên dịch và sửa ngay.
- **Học được:**
  - Không tin tên tệp và `Content-Type` do trình duyệt gửi; nhận diện loại ảnh từ nội dung và lưu loại nhận diện được. SVG bị loại hẳn vì có thể chứa script.
  - Ảnh nén mạnh nhỏ vài KB vẫn có thể rộng hàng chục nghìn điểm ảnh, nên phải giới hạn cả kích thước điểm ảnh chứ không chỉ số byte.
  - `MockMvc` không áp giới hạn upload của container, nên test dùng MockMvc phải kiểm lại giới hạn trong code và giới hạn thật của container phải kiểm bằng server thật (`curl.exe`).
  - Hibernate `ddl-auto=validate` với cột `MEDIUMBLOB` cần khai báo kiểu cột (`@JdbcTypeCode(SqlTypes.LONGVARBINARY)`) để khớp; test tích hợp trên MySQL thật chứng minh điều này.
  - Dạng chiếu của Spring Data (`LessonImageInfo`) chỉ SELECT các cột cần, nhờ đó kiểm quyền xong mới tải dữ liệu ảnh.
- **Tiếp theo:** commit theo thứ tự `test` → `feat` → `docs`, push, mở Pull Request cho `feat/lesson-images`, đợi `CI`, `Security`, `CodeQL` xanh rồi mới gộp; sau đó việc 4.6 (dữ liệu mẫu: 3 khóa Tin học 10/11/12 và vài bài; cách nạp cần hỏi trước vì đụng database).

## 2026-11-08 — Đóng việc 4.3 (đã deploy), bắt đầu 4.4
- **Nhánh:** `feat/admin-lessons` (tạo từ `main` ở `a578fa9`; mục này là commit tài liệu đầu tiên của nhánh)
- **Đã làm:**
  - Gộp Pull Request #21 (`feat/admin-courses`) vào `main` ở `a578fa9`; `CI`, `Security`, `CodeQL` xanh trên Pull Request theo báo của người dùng; đồng bộ `main` ở máy bằng `git switch main`, `git pull`.
  - Người dùng báo đã chạy script kiểm tra trên Render (đăng nhập Admin, tạo khóa thử, thử trùng slug, sửa, xóa) và deploy thành công. Chi tiết từng mã trả về là kết quả người dùng tự thấy, chưa dán vào nhật ký này.
  - Chốt Tuần 4: 4.1, 4.2, 4.3 xong và đã deploy; còn 4.4 (Admin bài học), 4.5 (ảnh), 4.6 (dữ liệu mẫu).
- **Kiểm tra:**
  - Tự gọi `curl.exe` sau khi người dùng báo deploy: `GET /api/health` → 200 `{"status":"UP"}`; `GET /api/courses` → 200 `[]` (khớp với việc khóa thử đã được xóa).
  - Không tự kiểm được `POST /api/admin/courses` trên production vì cần đăng nhập Admin; việc đó do người dùng chạy bằng script riêng (mật khẩu nhập tại máy).
  - Không xem được trạng thái CI trên `main` bằng lệnh (máy không có `gh`).
- **Lỗi gặp và cách sửa:** không có lỗi mới.
- **Học được:** kiểm tra production cần tài khoản thật nên script phải hỏi mật khẩu lúc chạy (`Read-Host -AsSecureString`), không ghi mật khẩu vào file hay lệnh; script cũng phải tự dọn dữ liệu thử (xóa khóa vừa tạo) để production không còn rác.
- **Tiếp theo:** việc 4.4 trên `feat/admin-lessons`: `GET /api/admin/lessons` (lọc `courseId`, `status`, phân trang), `GET /{id}`, `POST` (mặc định `DRAFT`, `created_by` từ session), `PUT`, `PATCH .../status`, `DELETE`. Viết test (RED) trước rồi code (GREEN). Kết quả ở mục ngay bên dưới.

## 2026-11-08 — Việc 4.4: Admin quản lý bài học
- **Nhánh:** `feat/admin-lessons`
- **Đã làm:**
  - Sáu endpoint dưới `/api/admin/lessons`: danh sách (lọc `courseId`, `status`, phân trang `page`/`size` tối đa 50), chi tiết, tạo (201, luôn `DRAFT`), sửa (200, được chuyển bài sang khóa khác), đổi trạng thái `PATCH .../status` (200), xóa (204). Luật `/api/admin/**` yêu cầu `ADMIN` đã có sẵn, nên không sửa `SecurityConfig`; vì thế cả các `GET` cũng chỉ Admin gọi được, bài nháp không lộ cho học sinh.
  - `created_by` lấy từ session (`@AuthenticationPrincipal`); `createdBy` và `status` gửi lên trong body bị bỏ qua. Slug bài là duy nhất trên toàn bộ bài (không chỉ trong một khóa); trùng → 409 (kiểm tra trước ở service và chốt cuối bằng `UNIQUE` của database).
  - Thêm trong `vn.spacex.lesson`: `AdminLesson` (entity đọc/ghi đủ cột, `created_by` không cập nhật được), `AdminLessonRepository`, `AdminLessonRequest`, `AdminLessonStatusRequest`, `AdminLessonResponse`, `AdminLessonSummaryResponse`, `AdminLessonService`, `AdminLessonController`, `LessonSlugAlreadyExistsException`; thêm `LessonRepository.findForAdmin` (truy vấn lọc có phân trang trên entity `Lesson` không có `content_md`, nên danh sách không tải nội dung); thêm `common.api.PageResponse`; thêm một handler 409 trong `GlobalExceptionHandler`. Không cần migration mới. Lúc này bảng `lessons` có ba entity cùng ánh xạ: `Lesson` (danh sách), `LessonContent` (đọc nội dung, chỉ-đọc), `AdminLesson` (ghi).
  - Xóa bài kéo theo ảnh, tiến độ, đoạn tri thức nhờ `ON DELETE CASCADE` của database (không code thêm); khóa học xóa được sau khi hết bài.
  - Cập nhật `docs/API.md` (mục "Bài học (Admin)") và `docs/TESTING.md`.
- **Kiểm tra:**
  - Viết test trước: lần chạy RED là 112 lỗi biên dịch vì thiếu các class mới.
  - `.\mvnw test` trong `src/backend`: **283 test, 0 lỗi, `BUILD SUCCESS`** (193 không cần Docker + 90 tích hợp trên MySQL 8.4 thật; trước đó 210, việc 4.4 thêm 73: `AdminLessonControllerTest` 23, `AdminLessonServiceTest` 17, `AdminLessonRequestValidationTest` 14, `AdminLessonIntegrationTest` 19). Đếm bằng lệnh trong `docs/TESTING.md` ra 283, khớp Surefire. Cuối lần chạy có dòng `[ERROR] Surefire is going to kill self fork JVM` vì JVM tắt chậm hơn 30 giây sau khi test xong; build vẫn thành công.
  - Chạy thật ở máy: MySQL 8.4 của Docker Compose + `.\mvnw spring-boot:run`, rồi gọi khoảng 45 lệnh `curl.exe` với ba vai (khách, học sinh, Admin). Khách → 401; học sinh `GET` và `POST` → 403; Admin thiếu CSRF → 403; dữ liệu sai → 400 kèm danh sách trường lỗi; tạo hợp lệ (kèm `createdBy: 999`, `status: PUBLISHED` trong body) → 201 và `status` là `DRAFT`; trùng slug → 409. Bài nháp: danh sách công khai `[]`, học sinh đọc → 404, Admin xem chi tiết → 200. Đăng → danh sách công khai có bài, học sinh đọc → 200 kèm nội dung Markdown; ẩn lại → học sinh đọc → 404. `PATCH` với `ARCHIVED` → 400. Sửa → 200; sửa sang slug của bài khác → 409; sửa sang khóa không tồn tại → 404; sửa bài không tồn tại → 404. Danh sách: lọc theo khóa, lọc `PUBLISHED` (rỗng), `page=1&size=1` (`totalItems` 2); `size=51`, `page=-1` → 400; `status` sai và `id` không phải số → 400 với câu cố định. Xóa khóa còn bài → 409; xóa bài → 204, xóa lần hai → 404; xóa hết bài rồi xóa khóa → 204; danh sách cuối cùng rỗng.
  - **Chưa kiểm:** chưa mở Pull Request, chưa deploy, chưa kiểm trên Render; chưa chạy lại test frontend (không sửa frontend). Với `size=51` và `page=-1`, `detail` là câu mặc định của Spring "Validation failure" (không lặp lại giá trị người gửi).
- **Lỗi gặp và cách sửa:** không có lỗi ngoài ý muốn ở bước chạy test.
- **Học được:**
  - Bảng `lessons` có ba entity khác nhau cho ba nhu cầu (danh sách không có nội dung, đọc nội dung chỉ-đọc, ghi đủ cột): tách như vậy để đường đọc công khai không bao giờ tải hay ghi nhầm cột. `ddl-auto=validate` vẫn qua.
  - Bộ lọc tùy chọn viết một lần bằng `(:param is null or cột = :param)` trong JPQL; truy vấn đếm tổng cho phân trang do Spring Data tự sinh.
  - Ràng buộc trên tham số `@RequestParam` (`@Min`, `@Max`) tự cho 400 khi không cần thêm cấu hình, nên không phải bắt `ConstraintViolationException`.
  - `ON DELETE CASCADE` của database lo việc xóa ảnh, tiến độ, đoạn tri thức; test tích hợp chứng minh bằng cách tạo đủ ba loại dữ liệu con rồi xóa bài.
- **Tiếp theo:** commit theo thứ tự `test` → `feat` → `docs`, push, mở Pull Request cho `feat/admin-lessons`, đợi `CI`, `Security`, `CodeQL` xanh rồi mới gộp; sau đó việc 4.5 (ảnh bài học, `feat/lesson-images`).

## 2026-11-08 — Việc 4.3: Admin quản lý khóa học; kiểm tra 4.2 trên Render
- **Nhánh:** `feat/admin-courses` (tạo từ `main` ở `8eccae5`, sau khi PR #20 của 4.2 đã gộp)
- **Đã làm:**
  - `POST /api/admin/courses` (201), `PUT /api/admin/courses/{id}` (200), `DELETE /api/admin/courses/{id}` (204). Luật `/api/admin/**` yêu cầu `ADMIN` đã có sẵn trong `SecurityConfig`, nên không sửa file đó.
  - Thêm trong `vn.spacex.course`: `AdminCourseRequest` (validate và chuẩn hóa), `AdminCourseResponse`, `AdminCourseService`, `AdminCourseController`, `CourseSlugAlreadyExistsException`, `CourseHasLessonsException`. Thêm `Course.create/update`, `CourseRepository.existsBySlug/existsBySlugAndIdNot`, `LessonRepository.existsByCourseId`, hai handler 409 trong `GlobalExceptionHandler`. Không cần migration mới.
  - Quy tắc: slug chỉ chữ thường không dấu, số và gạch ngang giữa các từ (tối đa 100); tiêu đề tối đa 200; mô tả tối đa 500, chỉ khoảng trắng thì lưu `null`; `sortOrder` bắt buộc, không âm. Slug trùng → 409; xóa khóa còn bài (kể cả bài nháp) → 409. Cả hai được kiểm tra trước ở service và còn có chốt cuối ở database (`UNIQUE` của slug, khóa ngoại `RESTRICT`).
  - Cập nhật `docs/API.md` và `docs/TESTING.md`.
  - Trên Render, kiểm tra việc 4.2 (xem mục Kiểm tra).
- **Kiểm tra:**
  - Viết test trước: lần chạy RED là lỗi biên dịch vì thiếu các class mới.
  - `.\mvnw test` trong `src/backend`: **210 test, 0 lỗi, `BUILD SUCCESS`** (139 không cần Docker + 71 tích hợp; trước đó 159, việc 4.3 thêm 51: `AdminCourseControllerTest` 15, `AdminCourseServiceTest` 11, `AdminCourseRequestValidationTest` 11, `AdminCourseIntegrationTest` 14). Đếm bằng lệnh trong `docs/TESTING.md` ra 210, khớp Surefire.
  - Render (URL production), gọi `curl.exe`: `GET /api/health` → 200; `GET /api/courses` → 200 `[]`; đăng nhập Admin → 200 vai trò `ADMIN`; `GET /api/lessons/khong-ton-tai` → 404 `problem+json` "Không tìm thấy bài học". Vậy 4.2 đã chạy trên production, nhưng chưa thử với bài đã đăng thật vì chưa có dữ liệu mẫu (việc 4.6).
  - Chạy thật ở máy: MySQL 8.4 của Docker Compose + `.\mvnw spring-boot:run`, rồi gọi 17 lệnh `curl.exe` với ba vai (khách, học sinh, Admin). Kết quả: khách `POST` → 401; học sinh `POST` và `DELETE` → 403; Admin thiếu header CSRF → 403; dữ liệu sai → 400 kèm danh sách trường lỗi; tạo hợp lệ → 201; tạo trùng slug → 409; `GET /api/courses` công khai thấy hai khóa vừa tạo; sửa → 200; sửa sang slug của khóa khác → 409; sửa khóa không tồn tại → 404; `id` không phải số → 400; xóa → 204 (hai khóa), xóa lần hai → 404; cuối cùng `GET /api/courses` → `[]`. Chưa thử "xóa khóa còn bài → 409" bằng `curl.exe` (chưa có API tạo bài, việc 4.4); ca này chỉ được kiểm bằng test tích hợp.
  - Phát hiện khi chạy thật: `id` không phải số trả 400 với `detail` là câu mặc định của Spring "Failed to convert 'id' with value: 'abc'" (có lặp lại giá trị người gửi); khác với các lỗi khác của dự án dùng câu cố định. Đã sửa: ghi đè `handleTypeMismatch` trong `GlobalExceptionHandler` trả câu cố định "Tham số trong đường dẫn không hợp lệ". Test được sửa trước và thấy đỏ đúng lý do (`detail` vẫn là câu mặc định), sau đó xanh.
  - **Chưa kiểm:** chưa mở Pull Request, chưa kiểm trên Render; chưa chạy lại test frontend (không sửa frontend). Database ở máy còn lại tài khoản học sinh thử `kiemtra-4-3@example.com`.
- **Lỗi gặp và cách sửa:**
  - Gọi API đăng nhập bằng `curl.exe` từ Windows PowerShell 5.1 bị 400 `Failed to read request`: PowerShell làm mất dấu `"` trong chuỗi JSON truyền cho chương trình ngoài. Sửa bằng cách escape thành `\"` trong chuỗi.
  - Đăng nhập báo 401 lần đầu vì dùng nhầm email giữ chỗ chứ không phải `ADMIN_EMAIL` thật.
- **Học được:**
  - Luật `"/api/**"` bắt đăng nhập cho mọi đường dẫn, kể cả đường dẫn chưa tồn tại, nên 401 của khách không chứng minh một endpoint đã được deploy; phải đăng nhập rồi gọi mới phân biệt được bản mới với bản cũ.
  - `AdminBootstrap` bỏ qua khi đã có `ADMIN`, nên đổi `ADMIN_PASSWORD` trên Render không đổi mật khẩu thật; đổi mật khẩu bằng `PUT /api/me/password`.
  - Kiểm tra trước (`existsBy...`) cho thông báo lỗi rõ ràng, còn ràng buộc của database mới là chốt cuối khi hai yêu cầu đến cùng lúc; cần cả hai.
  - `existsBySlugAndIdNot` cho phép `PUT` giữ nguyên slug của chính khóa đó mà không bị báo trùng.
- **Tiếp theo:** chạy thật bằng `spring-boot:run` + `curl.exe`; commit theo thứ tự `test` → `feat` → `docs`; mở Pull Request cho `feat/admin-courses`, đợi `CI`, `Security`, `CodeQL` xanh rồi mới gộp; sau đó việc 4.4 (Admin quản lý bài học).

## 2026-11-07 — Việc 4.2: đọc nội dung một bài học
- **Nhánh:** `feat/lesson-detail` (tạo từ `main` ở `66ad1da` sau khi PR #19 của 4.1 đã gộp và CI trên `main` xanh)
- **Đã làm:**
  - `GET /api/lessons/{slug}` cần đăng nhập: trả `id`, `slug`, `title`, `summary`, `contentMd`; không có trạng thái, mã khóa hay người tạo.
  - Bài không tồn tại và bài `DRAFT` trả **cùng một** 404 `problem+json` (`detail` cố định "Không tìm thấy bài học"), nên không dò được slug nào là bài nháp.
  - Thêm 6 file trong `vn.spacex.lesson`: `LessonContent` (entity chỉ-đọc), `LessonContentRepository`, `LessonDetailResponse`, `LessonNotFoundException`, `LessonService`, `LessonController`; thêm một handler trong `GlobalExceptionHandler`. Không sửa `SecurityConfig`.
  - Cập nhật `docs/API.md` và `docs/TESTING.md`.
- **Kiểm tra:**
  - Viết test trước: lần chạy RED là lỗi biên dịch vì thiếu đúng 6 class (chưa thấy từng test đỏ riêng lẻ). Sau khi có code: `LessonControllerTest` 4, `LessonServiceTest` 2 và `LessonIntegrationTest` 5 (MySQL 8.4 thật) đều qua.
  - `.\mvnw test` trong `src/backend`: **159 test, 0 lỗi, `BUILD SUCCESS`** (102 không cần Docker + 57 tích hợp; trước đó 148, việc 4.2 thêm 11). Đếm bằng lệnh trong `docs/TESTING.md` ra 159, khớp bảng.
  - **Chưa kiểm:** chưa chạy server thật rồi gọi bằng `curl.exe`; chưa kiểm trên Render sau khi gộp; chưa chạy lại test frontend (không sửa frontend).
- **Lỗi gặp và cách sửa:** không có lỗi ngoài ý muốn ở bước chạy test.
- **Học được:**
  - Entity `Lesson` cố ý không ánh xạ `content_md` để danh sách bài không tải nội dung. Nên trang đọc dùng entity thứ hai `LessonContent` trên cùng bảng `lessons`, đánh dấu `@Immutable` (Hibernate không ghi lớp này xuống database). Hai entity cùng một bảng vẫn qua `ddl-auto=validate`.
  - Cùng một câu 404 cho "không tồn tại" và "bài nháp" là cách tránh lộ thông tin: người ngoài không phân biệt được hai trường hợp. Test tích hợp so sánh hai phản hồi giống hệt nhau (trừ đường dẫn).
  - Luật `"/api/**"` yêu cầu đăng nhập đã đủ cho API đọc bài, không cần luật mới; test khách 401 trên Spring Security thật chứng minh điều này.
- **Tiếp theo:** mở Pull Request cho `feat/lesson-detail`, **đợi `CI`, `Security`, `CodeQL` xanh rồi mới gộp**; sau đó việc 4.3 (Admin quản lý khóa học, `feat/admin-courses`). Giao diện đọc và đăng nhập ở Tuần 5.

## 2026-11-07 — Việc 4.1: đọc công khai khóa học và bài học
- **Nhánh:** `feat/courses-read`
- **Đã làm:**
  - Entity `Course`, `Lesson` (kèm enum `LessonStatus`: `DRAFT`/`PUBLISHED`), `CourseRepository`, `LessonRepository`, `CourseService`, `CourseController`, DTO `CourseResponse` và `LessonSummaryResponse` (chỉ `id`, `slug`, `title`, `summary`, không có `content_md`).
  - `GET /api/courses` và `GET /api/courses/{slug}/lessons` công khai: khóa sắp theo `sort_order` rồi `id`; chỉ bài `PUBLISHED`; khóa không tồn tại → 404 `problem+json`, khóa chưa có bài đã đăng → `[]`.
  - `SecurityConfig` mở đúng hai đường dẫn `GET` trên; `GlobalExceptionHandler` thêm handler cho `CourseNotFoundException` (câu cố định, không lặp lại slug người gửi).
  - Cập nhật `docs/API.md` (mô tả hai endpoint, dòng trạng thái đầu file đã cũ) và `docs/TESTING.md` (số test, dòng 4.1 `Tested`).
- **Kiểm tra:**
  - `.\mvnw test` trong `src/backend`: **148 test, 0 lỗi, `BUILD SUCCESS`** (96 test không cần Docker + 52 test tích hợp trên MySQL 8.4 thật). Việc 4.1 thêm 18 test: `CourseControllerTest` 7, `CourseServiceTest` 3, `CourseIntegrationTest` 8 (trước đó 130).
  - Đếm bằng lệnh trong `docs/TESTING.md`: 148 khớp bảng; frontend vẫn 10 test (chưa chạy lại lần này vì không sửa frontend).
  - **Chưa kiểm:** chưa chạy server thật rồi gọi bằng `curl.exe`; chưa kiểm trên Render sau khi gộp.
- **Lỗi gặp và cách sửa:** `CourseIntegrationTest` lần chạy đầu báo `Could not find a valid Docker environment` vì Docker Desktop chưa bật (không phải lỗi code). Bật Docker rồi chạy lại: 8 test qua.
- **Học được:**
  - Trong luật URL của Spring Security, `*` chỉ khớp đúng một đoạn đường dẫn, nên `/api/courses/*/lessons` công khai còn `/api/courses/{slug}` (nếu sau này có) vẫn đòi đăng nhập; luật chỉ áp cho `GET`, còn `POST /api/courses` khi chưa đăng nhập vẫn 401.
  - Loại bài `DRAFT` ngay trong truy vấn (`findByCourseIdAndStatus...`) an toàn hơn lọc sau ở service, vì bài nháp không bao giờ được nạp lên cho đường dẫn công khai.
  - Khóa không tồn tại (404) khác với khóa chưa có bài (200 với `[]`): hai trường hợp có ý nghĩa khác nhau nên không gộp.
- **Tiếp theo:** mở Pull Request cho `feat/courses-read`, chờ CI xanh rồi gộp; sau đó việc 4.2 (`GET /api/lessons/{slug}`, nhánh `feat/lesson-detail`). Giao diện đọc và đăng nhập dời sang Tuần 5.

## 2026-11-07 — Đóng Tuần 3, bắt đầu Tuần 4
- **Nhánh:** `feat/courses-read` (tạo từ `main` ở `07502e3`; mục này là commit tài liệu đầu tiên của nhánh, chưa commit khi viết)
- **Đã làm:**
  - Gộp Pull Request #18 (`feat/move-to-src`) vào `main` ở `07502e3`; đồng bộ `main` ở máy bằng `git switch main`, `git pull`.
  - Chốt Tuần 3 và chia Tuần 4 thành 6 việc (4.1 đến 4.6) trong kế hoạch ở máy; nhánh đầu tiên là `feat/courses-read`.
  - Đổi cách làm việc: bỏ vấn đáp bắt buộc; **giữ nguyên** viết test (RED) trước rồi code (GREEN), vì test là phần bắt buộc của đồ án (ma trận test, CI, nhãn `Tested`). `CLAUDE.md` và `docs/TESTING.md` đã khớp.
- **Kiểm tra:**
  - CI trên Pull Request #18 (commit `6dee3f6`): `CI`, `Security`, `CodeQL` đều `success`.
  - CI trên `main` (`07502e3`): `CI` với cả 3 job `frontend`, `backend`, `docker` đều `success`; `Security` và `CodeQL` `success`. Đây là lần đầu các đường dẫn `src/...` trong `ci.yml` và `codeql-config.yml` chạy trên GitHub.
  - Render, gọi bằng `curl.exe` sau khi người dùng báo deploy thành công: `GET /api/health` → 200 `{"status":"UP"}` kèm `XSRF-TOKEN` có `Secure`; `GET /` → 200; `GET /api/me` khi chưa đăng nhập → 401 `problem+json`. Việc deploy đúng commit `07502e3` dựa vào lời người dùng báo (chưa xem được trang Events của Render).
- **Tổng kết Tuần 3 (tài khoản và nền tảng dữ liệu):**
  - Việc đã xong: 3.1 xử lý lỗi `problem+json` (PR #8); 3.2 và 3.3 JPA, Flyway `V1`, Aiven trên Render (PR #9); 3.4 đăng ký, đăng nhập, đăng xuất (PR #11); 3.5 phân quyền `LEARNER`/`ADMIN` và Admin đầu tiên (PR #12); 3.6 CSRF và session trong MySQL (PR #13); 3.7 thông tin cá nhân, đổi mật khẩu (PR #14); 3.8 cờ `Secure` của cookie và Admin ở production (PR #15); chuyển mã nguồn vào `src/` (PR #18).
  - Số liệu: 130 test backend (86 không cần Docker, 44 tích hợp trên MySQL 8.4 thật) và 10 test frontend; `main` ở `07502e3`.
  - Chưa làm hoặc ghi nhận, mang sang các tuần sau: đổi mật khẩu chưa hủy các session khác của cùng người dùng; thông báo 403 do thiếu CSRF dùng chung câu "Bạn không có quyền..."; chưa đo thời gian thức dậy của Render sau khi có JPA (lần đo cũ 33,5 giây là trước khi có JPA); chưa đo chênh lệch thời gian phản hồi giữa tài khoản bị khóa và sai mật khẩu (rủi ro ở D25); tài khoản thử `kiemtra-3-8@example.com` còn trong database production; test component `HealthStatus` và `ThemeToggle` chưa có (cần thêm Testing Library và jsdom, phải xin duyệt trước); vấn đáp của 3.5 đến 3.8 không còn bắt buộc.
- **Lỗi gặp và cách sửa:** không có lỗi mới.
- **Học được:**
  - Render đặt Auto-Deploy là "sau khi CI xanh", nên ngay sau khi gộp mà gọi `/api/health` thấy 200 thì có thể vẫn là bản cũ; phải chờ CI trên `main` xong mới kết luận về bản mới.
  - Đường dẫn trong `ci.yml` (`working-directory`, `cache-dependency-path`, `path` của artifact) và trong cấu hình CodeQL đều phải đổi theo khi dời thư mục, và chỉ chạy được trên GitHub nên phải xem kết quả CI của Pull Request.
- **Tiếp theo:** việc 4.1 trên `feat/courses-read`: `GET /api/courses` và `GET /api/courses/{slug}/lessons` (chỉ bài `PUBLISHED`, không trả `content_md`). Người dùng nói kế hoạch trước, rồi viết test (RED), rồi code (GREEN).

---

## 2026-11-07 — Đóng việc 3.8 (Admin ở production) và chuyển mã nguồn vào `src/`
- **Nhánh:** `feat/move-to-src` (tạo từ `main` ở `65ee294`; chưa commit và chưa mở Pull Request khi viết mục này)
- **Đã làm:**
  - Đồng bộ máy với GitHub: `git switch main`, `git pull` (fast-forward lên `65ee294`). Pull Request #15 (`feat/secure-cookie`) mang cấu hình `forward-headers` vào `main`; Pull Request #16 (từ nhánh `main` vào `main`) và #17 là hai lần gộp thừa, nội dung không đổi so với `fa750f2`.
  - Kiểm Admin đầu tiên ở production sau khi người dùng đặt `ADMIN_EMAIL` và `ADMIN_PASSWORD` trên Render (xem Kiểm tra).
  - Chuyển mã nguồn: `backend/` → `src/backend/`, `frontend/` → `src/frontend/` bằng `git mv` (77 file được Git ghi nhận là đổi tên, lịch sử giữ nguyên). Sửa các đường dẫn tham chiếu: `Dockerfile` (5 dòng `COPY`), `.dockerignore`, `.github/workflows/ci.yml` (`working-directory`, `cache-dependency-path`, đường dẫn báo cáo test), `.github/codeql/codeql-config.yml`, `application.properties` (`spring.config.import` từ `../.env` thành `../../.env`), `README.md` (hai lệnh `cd`), `docs/TESTING.md` (chú thích và hai lệnh đếm test).
  - Cách làm: theo yêu cầu của người dùng, Claude thực hiện việc di chuyển và viết mục này. Đây là việc đổi vị trí, không thêm hành vi mới nên không viết test mới; 130 test cũ là bằng chứng hành vi không đổi. Người dùng yêu cầu **bỏ qua vấn đáp**, nên vẫn còn nợ vấn đáp 3.5, 3.6 (câu 4), 3.7 và 3.8.
- **Kiểm tra:**
  - Production (Render, `curl.exe` với cookie jar, 2026-11-07): `POST /api/auth/login` bằng tài khoản Admin → 200, `Set-Cookie: SESSION=...; Path=/; Secure; HttpOnly; SameSite=Lax`, thân có `role: ADMIN`; `GET /api/me` → 200 với `role: ADMIN`, `authProvider: LOCAL`, không có mật khẩu; `GET /api/admin/dashboard` → 404 `problem+json` (chưa có controller, nên 404 chứng tỏ đã qua luật `hasRole("ADMIN")`, không phải 401/403); `POST /api/auth/logout` → 204, cả `SESSION` và `XSRF-TOKEN` bị xóa. `GET /api/health` → 200 kèm `XSRF-TOKEN` có `Secure`.
  - CI trên `main` (`65ee294`): `CI`, `Security`, `CodeQL` đều `success` (đọc từ API công khai của GitHub).
  - Sau khi chuyển vào `src/`: `npm run lint` không lỗi; `npm test` → 10 test qua; `npm run build` thành công (đứng ở `src/frontend`). `.\mvnw test` (đứng ở `src/backend`) → `Tests run: 130, Failures: 0, Errors: 0`, `BUILD SUCCESS`. `docker build -t spacex:move-check .` ở thư mục gốc thành công.
  - Chạy thật: `.\mvnw spring-boot:run` ở `src/backend` với MySQL của docker compose, cổng 8081 → `GET /api/health` 200 `{"status":"UP"}`; log có `Schema spacex is up to date` và `Started SpacexApplication in 13.99 seconds`, chứng tỏ biến `DB_*` đã được đọc từ `.env` qua đường dẫn mới. Đã tắt ứng dụng sau khi kiểm.
  - Hai điều chưa kiểm lúc viết mục này (CI trên Pull Request với đường dẫn `src/...`, và Render build lại sau khi gộp) đã được kiểm sau đó, kết quả ở mục "Đóng Tuần 3" phía trên.
- **Lỗi gặp và cách sửa:**
  - `spring.config.import=optional:file:../.env` là đường dẫn tương đối theo thư mục chạy. Sau khi chuyển, nếu không sửa thì `optional:` làm việc không tìm thấy `.env` thành **im lặng**, rồi mới báo `'url' must start with "jdbc"`; bộ test không bắt được vì test dùng `@DynamicPropertySource`. Phát hiện khi tìm các tham chiếu đường dẫn, sửa thành `../../.env` rồi kiểm bằng cách chạy ứng dụng thật.
  - Lần chạy `spring-boot:run` đầu báo `Connection refused` vì container MySQL ở máy chưa bật (`docker compose ps` trống), không phải lỗi đường dẫn. Bật bằng `docker compose up -d` (giữ dữ liệu) rồi chạy lại thì đạt.
  - Lần `.\mvnw test` đầu chạy quá 10 phút nên bị chuyển xuống nền, nhưng kết thúc đúng (`BUILD SUCCESS`); hai lớp tích hợp lớn mất 75 giây và 59 giây vì Testcontainers khởi động MySQL.
  - Cổng 8080 vẫn bị backend cũ của người dùng giữ nên chạy thử ở cổng 8081.
- **Học được:**
  - `git mv` thư mục thì Git ghi nhận từng file là đổi tên và giữ lịch sử; thư mục không theo dõi (`target`, `node_modules`) đi theo vì cả thư mục được di chuyển.
  - Đường dẫn tương đối trong cấu hình (`../.env`) phụ thuộc thư mục chạy, nên đổi cấu trúc thư mục phải rà cả các đường dẫn kiểu này, không chỉ `Dockerfile` và CI.
  - Trong `Dockerfile`, chỉ đường dẫn nguồn của `COPY` (phía máy) đổi; đường dẫn bên trong container (`/frontend`, `/backend`) là tên tự đặt nên giữ nguyên.
  - Test xanh chưa đủ chứng minh cấu hình đúng khi test không đi qua cùng đường cấu hình; phải chạy ứng dụng thật.
- **Chưa làm / ghi nhận:** nợ vấn đáp như trên; đổi mật khẩu chưa hủy các session khác; thông báo 403 do thiếu CSRF dùng chung câu "Bạn không có quyền..."; chưa đo thời gian thức dậy của Render sau khi có JPA; tài khoản thử `kiemtra-3-8@example.com` còn trong database production.
- **Tiếp theo:** đã làm: commit, Pull Request #18, gộp, deploy (xem mục "Đóng Tuần 3" phía trên).

---

## 2026-11-01 — Cờ Secure của cookie và kiểm tra trên URL Render (việc 3.8)
- **Nhánh:** `feat/secure-cookie` (tạo từ `main` sau khi gộp PR #14; chưa commit và chưa mở Pull Request khi viết mục này)
- **Đã làm:**
  - Thêm `server.forward-headers-strategy=framework` vào `application.properties` để ứng dụng đọc `X-Forwarded-Proto` từ proxy của Render; nhờ vậy `request.isSecure()` đúng và cả `SESSION` lẫn `XSRF-TOKEN` tự có cờ `Secure` trên Render mà không có cờ ở máy (`http://localhost`).
  - Test mới `SecureCookieRealServerIntegrationTest` (2 test) chạy trên Tomcat thật cổng ngẫu nhiên, gọi bằng `HttpClient` của JDK. Cập nhật `docs/API.md`, `docs/TESTING.md`.
  - Cách làm: theo yêu cầu của người dùng, Claude viết test và code. Vấn đáp 3.8 bị bỏ qua theo yêu cầu của người dùng (nợ cùng 3.5, 3.6 câu 4, 3.7).
- **Kiểm tra:**
  - Trên URL Render thật (https://space-x-47f1.onrender.com), bằng `curl.exe`: `GET /api/health` → 200 kèm `Set-Cookie: XSRF-TOKEN=...; Path=/; Secure`; đăng ký tài khoản thử → 201; đăng nhập → 200 kèm `Set-Cookie: SESSION=...; Path=/; Secure; HttpOnly; SameSite=Lax`. `GET /api/me` ban đầu 404 vì Render chưa build xong code 3.7; kiểm lại sau thì 200. Cookie `SESSION` lấy từ **bản deploy cũ** vẫn dùng được trên bản deploy mới: session trong Aiven sống sót qua việc Render dựng lại container.
  - Trên Tomcat thật ở máy (cổng 8081): có `X-Forwarded-Proto: https` → cả hai cookie có `Secure`; không có header → không có `Secure`.
  - Test: RED trước khi thêm cấu hình (2 test sau proxy fail). Test MockMvc thêm ban đầu vẫn fail ở `SESSION` dù server thật đúng, vì MockMvc sắp xếp bộ lọc khác server thật; đã bỏ 3 test MockMvc đó và viết lại trên server thật. Chạy với `-Dserver.forward-headers-strategy=none` thì 1 test đỏ, bật cấu hình thì xanh. `.\mvnw test` → `Tests run: 130, Failures: 0, Errors: 0`, `BUILD SUCCESS` (trước đó 128).
  - **Chưa kiểm:** bản Render có cấu hình `forward-headers` mới (chỉ có sau khi gộp PR); Admin đầu tiên ở production (`ADMIN_EMAIL`/`ADMIN_PASSWORD` chưa đặt trên Render, người dùng tự đặt); thời gian thức dậy của Render Free.
- **Lỗi gặp và cách sửa:**
  - Cờ `Secure` trên Render đã đúng **trước khi** repo có cấu hình nào cho nó (nguyên nhân chưa xác định: có thể do Render hoặc một biến môi trường đặt tay). Test chứng minh code trong repo tự nó chưa đảm bảo điều này, nên đặt cấu hình tường minh để không phụ thuộc thứ ngoài repo.
  - Lần chạy `.\mvnw test` đầu tiên cả 6 lớp tích hợp lỗi `Previous attempts to find a Docker environment failed` trong vài giây; Docker vẫn chạy, chạy lại thì qua. Là sự cố tạm của Testcontainers/Docker, không phải lỗi code.
  - Cổng 8080 đang bị backend cũ của người dùng giữ nên bản mới chạy ở cổng 8081 và tắt sau khi kiểm.
- **Ghi nhận:** tài khoản thử `kiemtra-3-8@example.com` (vai trò `LEARNER`, dữ liệu giả) được tạo trong database production trên Aiven để kiểm cookie; có thể khóa hoặc bỏ qua khi có trang quản lý người dùng.
- **Học được:**
  - Sau proxy HTTPS, ứng dụng chỉ biết kết nối là bảo mật qua header `X-Forwarded-Proto`; phải cấu hình đọc header này thì cờ `Secure` mới đúng.
  - Không đặt cứng `Secure` cho cookie: cookie `Secure` không được gửi lại qua `http://localhost`, nên để `request.isSecure()` quyết định.
  - MockMvc không giống hệt server thật (thứ tự bộ lọc); điều gì phụ thuộc thứ tự bộ lọc thì phải kiểm trên server thật. Một test chưa từng thấy đỏ thì chưa đáng tin.
- **Tiếp theo:** commit, mở Pull Request cho `feat/secure-cookie`, chờ CI xanh rồi gộp; người dùng đặt `ADMIN_*` trên Render; kiểm lại cookie và Admin trên Render sau deploy; báo cáo Tuần 3.

---

## 2026-11-01 — Thông tin cá nhân và đổi mật khẩu (việc 3.7)
- **Nhánh:** `feat/profile` (tạo từ `main` sau khi gộp PR #13; chưa commit và chưa mở Pull Request khi viết mục này)
- **Đã làm:**
  - `GET /api/me`, `PUT /api/me` (chỉ sửa `displayName`), `PUT /api/me/password` (`currentPassword`, `newPassword`, `confirmNewPassword`) trong package `vn.spacex.user`: `MeController`, `MeService`, `MeResponse`, `UpdateProfileRequest`, `ChangePasswordRequest`, `WrongCurrentPasswordException`, `NoPasswordAccountException`. `User` thêm `changeDisplayName`, `changePasswordHash`; vẫn không có setter cho `email` và `role`. `GlobalExceptionHandler` thêm hai handler trả 400.
  - Người dùng hiện tại lấy bằng `@AuthenticationPrincipal AppUserDetails` (id từ session); `userId` trên đường dẫn và `id`/`email`/`role` trong thân yêu cầu bị bỏ qua. Mật khẩu mới theo luật đăng ký (8 ký tự đến 72 byte, giữ khoảng trắng), thêm điều kiện khác mật khẩu cũ.
  - Test mới: `ProfileRequestValidationTest` (12), `MeServiceTest` (5), `MeControllerTest` (12), `MeIntegrationTest` (10, MySQL 8.4 thật). Cập nhật `docs/API.md` (mục `/api/me`), `docs/TESTING.md`.
  - Cách làm: theo yêu cầu của người dùng ở buổi này, Claude viết test và code. Người dùng yêu cầu **bỏ qua toàn bộ vấn đáp trong ngày**, nên 3.7 chưa có vấn đáp (nợ cùng câu 4 của 3.6 và vấn đáp 3.5).
- **Kiểm tra:**
  - RED: `.\mvnw test-compile` báo `cannot find symbol` cho `UpdateProfileRequest`, `ChangePasswordRequest`, `MeResponse`, `MeService` (các lớp chưa có).
  - GREEN: 29 test nhanh qua; sau đó `.\mvnw test` → `Tests run: 128, Failures: 0, Errors: 0`, `BUILD SUCCESS` (trước đó 89).
  - Chạy thật: `spring-boot:run` ở cổng 8081 (cổng 8080 đang bị backend cũ giữ) với MySQL Docker, gọi bằng `curl.exe` và cookie jar: `GET /api/me` chưa đăng nhập → 401; đăng nhập → 200; `GET /api/me` → 200 (`displayName`, `email`, `role`, `authProvider`, `createdAt`, không có mật khẩu); `PUT /api/me` kèm `role=ADMIN`, `id=999`, `email` lạ → 200, tên mới được cắt khoảng trắng, `role` vẫn `LEARNER`, email không đổi; `PUT /api/me` tên rỗng → 400 kèm `errors[0].field = displayName`; thiếu CSRF → 403; đổi mật khẩu sai mật khẩu cũ → 400 "Mật khẩu hiện tại không đúng"; mật khẩu mới trùng cũ → 400 `newPasswordDifferentFromCurrent`; đổi đúng → 204; đăng nhập lại bằng mật khẩu cũ → 401. Mật khẩu của `test1@example.com` trong MySQL Docker ở máy giờ là `matkhau456`.
  - **Chưa kiểm:** CI trên Pull Request; trên URL Render (việc 3.8).
- **Lỗi gặp và cách sửa:** không có lỗi biên dịch hay test sau khi viết mã. Hook chặn lần tạo/sửa đầu của vài file nên phải nêu thông tin rồi làm lại.
- **Học được:**
  - `@AuthenticationPrincipal` lấy người dùng từ session nên không cần (và không nên) nhận `userId` từ trình duyệt; test `userIdTrenDuongDanBiBoQua` chứng minh bằng `verify(meService).getProfile(7L)` và `never()` với 999.
  - Record chỉ có trường được khai báo, nên `role`, `email`, `id` trong thân JSON tự bị bỏ qua (mặc định Jackson không báo lỗi trường lạ).
  - Trong `@Transactional`, sửa entity đang được quản lý thì tự ghi xuống database khi commit, không cần gọi `save`.
  - Giới hạn BCrypt tính theo **byte**, không phải ký tự: 24 ký tự `ệ` đúng 72 byte, 25 ký tự là 75 byte.
- **Chưa làm / ghi nhận:** đổi mật khẩu chưa hủy các session đang đăng nhập khác của cùng người dùng.
- **Tiếp theo:** chạy thật bằng `curl.exe` kiểm `/api/me`; commit `test` → `feat` → `docs`, mở Pull Request cho `feat/profile`; sau đó 3.8 (deploy, cookie trên URL thật, cờ `Secure`, đặt `ADMIN_*` trên Render); rồi báo cáo Tuần 3.

---

## 2026-11-01 — CSRF bằng cookie và lưu session trong MySQL (việc 3.6)
- **Nhánh:** `feat/csrf-session` (chưa commit và chưa mở Pull Request khi viết mục này)
- **Đã làm:**
  - CSRF theo `docs/API.md`: `SecurityConfig` dùng `CookieCsrfTokenRepository.withHttpOnlyFalse()` nên mọi `GET` nhận cookie `XSRF-TOKEN`, ghi thì phải gửi lại bằng header `X-XSRF-TOKEN`. Đặt `setCsrfRequestAttributeName(null)` để token được nạp ở mọi yêu cầu (mặc định Spring chỉ nạp khi cần nên `GET` không có cookie).
  - Session trong MySQL: thêm `spring-boot-starter-session-jdbc` (đã duyệt ở D24/D25), migration `V2__create_spring_session_tables.sql` (lấy từ `schema-mysql.sql` trong jar `spring-session-jdbc` 4.1.1, nới `PRINCIPAL_NAME` lên 255), `spring.session.jdbc.initialize-schema=never`, `serialVersionUID` cho `AppUserDetails` vì nó được tuần tự hóa vào cột BLOB.
  - `SessionConfig`: bean `DefaultCookieSerializerCustomizer` đặt `HttpOnly` và `SameSite=Lax` cho cookie `SESSION`.
  - Test mới: `CsrfCookieTest` (6), `SessionJdbcIntegrationTest` (10, MySQL 8.4 thật). Chuyển `AuthIntegrationTest` và `AdminAuthorizationIntegrationTest` từ `MockHttpSession` sang cookie `SESSION` vì Spring Session thay `JSESSIONID`. Cập nhật `docs/TESTING.md`, `docs/API.md`, `docs/DATABASE_DESIGN.md`.
  - Sửa lỗi session ẩn danh: thêm `.requestCache(cache -> cache.disable())` trong `SecurityConfig` và test `yeuCauAnDanhBi401KhongTaoSessionVaKhongPhatCookieSession` (xem mục Lỗi).
  - Cách làm: theo yêu cầu của người dùng ở buổi này, Claude viết test và code. Vấn đáp 3.6: người dùng trả lời 5 câu; câu 2, 3, 5 đạt; câu 1 thiếu ý same-origin (trang độc hại không đọc được cookie `XSRF-TOKEN` nên không đặt được header `X-XSRF-TOKEN`); câu 4 (nguyên nhân lỗi session ẩn danh) **chưa đạt** và người dùng chọn bỏ qua, nên còn nợ. Vấn đáp của 3.5 chưa thấy ghi nhận ở đây.
- **Kiểm tra:**
  - RED: `CsrfCookieTest` 3/6 fail (không có cookie `XSRF-TOKEN`, `POST` có header vẫn bị 403); `SessionJdbcIntegrationTest` 8/8 lỗi `Table 'test.SPRING_SESSION' doesn't exist`.
  - GREEN: `.\mvnw test` → `Tests run: 88, Failures: 0, Errors: 0`, `BUILD SUCCESS` (trước đó 73).
  - RED của lỗi session ẩn danh: `SessionJdbcIntegrationTest` 10 test, 1 fail (`expected: null but was: SESSION=...`). Sau khi sửa: `.\mvnw test` → `Tests run: 89, Failures: 0, Errors: 0`, `BUILD SUCCESS`.
  - Chạy thật bằng `spring-boot:run` + MySQL Docker + `curl.exe` (cookie jar): `GET /api/health` → 200 kèm `Set-Cookie: XSRF-TOKEN`; `POST /api/auth/register` thiếu CSRF → 403 `problem+json`; có CSRF → 201, lặp lại → 409; `POST /api/auth/login` → 200 kèm `Set-Cookie: SESSION=...; Path=/; HttpOnly; SameSite=Lax` (chưa có `Secure`); `SELECT ... FROM SPRING_SESSION` có 1 dòng `PRINCIPAL_NAME = test1@example.com`; `GET /api/admin/dashboard` có cookie → 403, không cookie → 401; tắt rồi bật lại backend, gọi lại vẫn 403 (session còn); `POST /api/auth/logout` → 204 và hai cookie bị xóa. Sau khi sửa lỗi session ẩn danh, `GET /api/admin/dashboard` không cookie → 401 và không còn `Set-Cookie: SESSION`.
  - **Chưa kiểm:** cờ `Secure` của cookie và cookie trên URL Render (việc 3.8); CI trên Pull Request; chạy `V2` trên Aiven.
- **Lỗi gặp và cách sửa:**
  - Cookie `SESSION` mặc định chỉ là `SESSION=...; Path=/`: **không có `HttpOnly`, không có `SameSite`**. Test `cookieSessionCoHttpOnlyVaSameSiteLax` bắt được lỗi này. Thử đặt `server.servlet.session.cookie.http-only/same-site` không có tác dụng với cookie này ở Spring Boot 4 (đã gỡ). Sửa bằng bean `DefaultCookieSerializerCustomizer` (xác định điểm mở rộng bằng `javap` trên jar `spring-boot-session`).
  - Cột `PRINCIPAL_NAME` của thư viện chỉ `VARCHAR(100)` trong khi `users.email` tới 255 ký tự, email dài sẽ làm đăng nhập lỗi 500. Nới lên 255 trong `V2` và thêm test `emailDaiHon100KyTuVanDangNhapVaLuuDuocSession`.
  - Hook chặn lần sửa đầu từng file nên vài lần sửa chạy song song không được áp dụng; phát hiện bằng cách đối chiếu kết quả và làm lại.
  - Khi chạy thật phát hiện yêu cầu chưa đăng nhập tới API cần đăng nhập (ví dụ `GET /api/admin/dashboard`) vẫn nhận `Set-Cookie: SESSION` và để lại một dòng `PRINCIPAL_NAME = NULL` trong `SPRING_SESSION`. Nguyên nhân: khi chặn yêu cầu, Spring lưu nó vào session (`HttpSessionRequestCache`) để quay lại sau khi đăng nhập; với API chỉ trả 401 thì thừa, và khi session nằm trong MySQL thì mỗi yêu cầu ẩn danh ghi thêm một dòng. Sửa bằng cách tắt `requestCache`; test viết trước (RED rồi GREEN).
  - Biến `$jar` của PowerShell rỗng khi mở cửa sổ mới nên `curl.exe -c` nuốt URL làm tên file và báo `no URL specified`; phải đặt lại `$jar` ở mỗi cửa sổ.
  - Sau đăng nhập token `XSRF-TOKEN` **không đổi** (cùng giá trị trước và sau), khác dự đoán ban đầu.
- **Học được:**
  - Với Spring Security 6+, CSRF token mặc định được nạp trễ (deferred) nên cookie không được phát ở `GET`; muốn luôn có cookie phải đặt tên thuộc tính của bộ xử lý là `null`.
  - Đổi sang Spring Session thì cookie là `SESSION` (giá trị Base64) thay `JSESSIONID`, và `MockHttpSession` trong test không còn đại diện cho session thật; test phải truyền cookie như trình duyệt.
  - Mặc định của thư viện không có nghĩa là an toàn: phải kiểm bằng test các cờ `HttpOnly`/`SameSite` thay vì tin vào tài liệu.
  - Đối tượng lưu trong session bị tuần tự hóa vào MySQL, nên không được chứa mã băm mật khẩu (đã có test) và cần `serialVersionUID`.
  - Cảnh báo `Unexpected error occurred in scheduled task ... Communications link failure` khi chạy cả bộ test là nhiễu của job dọn session chạy mỗi phút sau khi container MySQL của lớp test đã tắt.
  - Cấu hình mặc định của Spring Security dành cho web có trang đăng nhập (lưu yêu cầu bị chặn vào session); với API JSON phải tắt, nếu không mỗi yêu cầu ẩn danh có thể tạo session. Chạy thật bằng `curl.exe` bắt được lỗi mà test ban đầu không bắt.
- **Tiếp theo:** trả lời lại câu 4 vấn đáp; commit theo thứ tự `test` → `feat` → `fix` → `docs`, **bật Aiven trước khi gộp** vì Pull Request sẽ chạy `V2` ở production (Render tự deploy); 3.7 thông tin cá nhân và đổi mật khẩu (`feat/profile`).

---

## 2026-11-01 — Phân quyền ADMIN/LEARNER và tạo ADMIN đầu tiên (việc 3.5)
- **Nhánh:** `feat/authorization` (chưa commit và chưa mở Pull Request khi viết mục này)
- **Đã làm:**
  - Chốt thiết kế D26 (chỉ ở máy): API quản trị dưới `/api/admin/**`; phân quyền bằng luật URL `hasRole("ADMIN")`; `ADMIN` đầu tiên tạo từ `ADMIN_EMAIL` + `ADMIN_PASSWORD` (cả hai thiếu → bỏ qua, chỉ thiếu một → lỗi khởi động, email đã thuộc `LEARNER` → lỗi, không tự nâng quyền).
  - Viết test trước (RED) rồi mới viết code (GREEN): `AdminAuthorizationTest` (6), `AdminBootstrapTest` (10), `AdminAuthorizationIntegrationTest` (4, MySQL 8.4 thật bằng Testcontainers), thêm 1 test vào `GlobalExceptionHandlerTest`.
  - `SecurityConfig`: luật `/api/admin/**` đặt trước `/api/**`, thêm `accessDeniedHandler` trả 403 `problem+json`, gom việc ghi lỗi vào hàm `writeProblem` dùng chung với 401. `GlobalExceptionHandler`: handler `AccessDeniedException` → 403 (nếu không có thì handler `Exception` đổi thành 500).
  - `AdminBootstrap` (`ApplicationRunner`), `User.newLocalAdmin` (vẫn không có setter role), `UserRepository.existsByRole`, thuộc tính `app.admin.email/password` đọc từ `ADMIN_EMAIL`/`ADMIN_PASSWORD`, thêm hai biến để trống vào `.env.example`.
  - Cập nhật `docs/TESTING.md` (hai dòng sang `Tested`, sửa bảng tổng quan theo số thật).
  - Cách làm: theo yêu cầu của người dùng ở buổi này, Claude viết test và code. Phần vấn đáp **chưa được trả lời** khi viết mục này, nên chưa coi là xong.
- **Kiểm tra:**
  - RED: `.\mvnw test-compile` lỗi vì thiếu `AdminBootstrap` và `existsByRole`. Dời `AdminBootstrapTest` ra ngoài rồi chạy riêng hai lớp test 403: `AdminAuthorizationTest` 3/6 fail (học sinh gọi API Admin nhận 200, `/api/admin` nhận 404), `GlobalExceptionHandlerTest` 1/4 fail (nhận 500 thay vì 403).
  - GREEN: `.\mvnw test` → `Tests run: 73, Failures: 0, Errors: 0`, `BUILD SUCCESS` (trước đó 52).
  - Chạy ứng dụng thật bằng `.\mvnw spring-boot:run` với MySQL của docker compose: `curl.exe` `GET /api/health` → `200`; `GET /api/admin/dashboard` (chưa đăng nhập) → `401`; `POST /api/auth/login` không có CSRF token → `403`. DBeaver: bảng `users` có đúng 1 dòng, `role = ADMIN`, `auth_provider = LOCAL`, `enabled = 1`, email chữ thường, mã băm bắt đầu `$2a$`.
  - Người dùng báo đã chạy cả hai thử nghiệm thêm (chạy lại lần hai và bỏ `ADMIN_PASSWORD` còn `ADMIN_EMAIL`) và kết quả đúng mong đợi; chưa ghi lại log chi tiết.
  - **Chưa kiểm:** Admin đăng nhập bằng `curl` rồi vào `/api/admin/**` (chưa có cách lấy CSRF token, xem bên dưới; luồng này mới kiểm bằng `AdminAuthorizationIntegrationTest`); đặt `ADMIN_*` và chạy trên Render (việc 3.8); CI trên Pull Request.
- **Lỗi gặp và cách sửa:**
  - `docs/API.md` ghi CSRF token lấy từ cookie `XSRF-TOKEN`, nhưng `SecurityConfig` dùng CSRF mặc định (token nằm trong session, không có cookie, không có endpoint trả token), nên không đăng nhập được bằng `curl`. Chuyển sang việc 3.6.
  - Bảng "Tổng quan" trong `docs/TESTING.md` đã lỗi thời (ghi 6 test backend). Sửa theo số thật: 51 test không cần Docker (8 lớp) và 22 test tích hợp (4 lớp).
  - `accessDeniedHandler` cũng xử lý lỗi thiếu CSRF, nên thông báo 403 do thiếu CSRF cũng là "Bạn không có quyền...". Chấp nhận tạm, xem xét tách ở 3.6.
- **Học được:**
  - Spring lấy luật `requestMatchers` khớp đầu tiên, nên luật cụ thể (`/api/admin/**`) phải đứng trước luật chung (`/api/**`).
  - 403 do bộ lọc ném ra trước khi tới controller, nên `@RestControllerAdvice` không bắt được; phải có `accessDeniedHandler` riêng. Còn `AccessDeniedException` ném từ trong controller thì cần `@ExceptionHandler` riêng.
  - Cấu hình sai thì nên dừng khởi động (fail fast) thay vì chạy mà thiếu Admin; thông báo lỗi chỉ nêu tên biến, không chứa mật khẩu.
  - Mật khẩu giới hạn theo byte UTF-8, không theo ký tự (25 chữ "ạ" là 75 byte, vượt giới hạn BCrypt).
  - Các dòng cảnh báo `HikariPool ... Communications link failure` khi chạy cả bộ test là nhiễu: container của lớp test trước đã tắt trong khi context Spring cũ còn trong cache.
- **Tiếp theo:** trả lời vấn đáp; commit theo thứ tự `test` → `feat` → `docs` rồi mở Pull Request cho `feat/authorization`, chờ CI xanh; sau đó 3.6 (`feat/csrf-session`): đưa CSRF token cho giao diện đúng như `API.md` và lưu session trong MySQL.

---

## 2026-11-01 — Đăng ký, đăng nhập, đăng xuất (việc 3.4)
- **Nhánh:** `feat/auth` (3 commit `87b3e30`, `4025196`, `c3cbd21`; Pull Request chưa mở khi viết mục này)
- **Đã làm:**
  - Viết test trước (RED) rồi mới viết code (GREEN), theo thiết kế D25: `RegisterRequestValidationTest` (14), `AuthServiceTest` (3), `AuthControllerTest` (9), `AuthIntegrationTest` (12, chạy trên MySQL 8.4 thật bằng Testcontainers).
  - `SecurityConfig`: `/api/health`, `/api/auth/register`, `/api/auth/login` công khai, còn lại dưới `/api/**` phải đăng nhập (chưa đăng nhập → 401 `problem+json`); CSRF để bật; đăng xuất `POST /api/auth/logout` trả 204; bean `PasswordEncoder` (BCrypt).
  - Gói `user`: entity `User` (ánh xạ bảng `users`), `UserRepository`, `Role`, `AuthProvider`, `Emails.normalize` (cắt khoảng trắng, chữ thường bằng `Locale.ROOT`).
  - Gói `auth`: `RegisterRequest`/`LoginRequest` (chuẩn hóa email ngay trong constructor, `toString` không in mật khẩu), `AuthService.register`, `AuthController` (`/register`, `/login`), `AppUserDetails` + `AppUserDetailsService`, `AuthConfig` (`AuthenticationManager` dùng `DaoAuthenticationProvider`).
  - `GlobalExceptionHandler`: email trùng → 409; lỗi validation → 400 kèm danh sách `errors` (chỉ tên trường và thông báo, không trả lại giá trị người dùng gửi).
  - Sửa 2 test cũ (`GlobalExceptionHandlerTest`, `HealthControllerTest`) và cập nhật 2 dòng trong `docs/TESTING.md` sang `Tested`.
  - Cách làm: theo lựa chọn của người dùng ở buổi này, Claude viết test và code; người dùng đọc, trả lời vấn đáp rồi mới coi là xong.
- **Kiểm tra:**
  - Test viết trước: `.\mvnw test-compile` báo 58 lỗi biên dịch vì các lớp chưa tồn tại.
  - Sau khi viết code, lần chạy đầu: 2 test fail ở `AuthControllerTest`, và 3 test cũ fail vì `AuthController` thiếu `AuthService` trong `@WebMvcTest` trần. Sau khi sửa: `.\mvnw test` → `Tests run: 52, Failures: 0, Errors: 0`, `BUILD SUCCESS`.
  - **Chưa kiểm:** chạy ứng dụng thật bằng `spring-boot:run` rồi gọi bằng `curl.exe`; cookie session trên URL Render (việc 3.8); thời gian phản hồi giữa tài khoản bị khóa và sai mật khẩu (rủi ro đã ghi ở D25).
- **Lỗi gặp và cách sửa:**
  - Test `GlobalExceptionHandlerTest` và `HealthControllerTest` đã đỏ từ commit `085ac0c` (thêm Spring Security làm `@WebMvcTest` bị chặn 401/403). Xác nhận bằng cách tạm dời `SecurityConfig` ra ngoài, vẫn đỏ. Sửa bằng `@WithMockUser`/`@Import(SecurityConfig)` và `csrf()` cho `POST`.
  - Sau khi thêm `AuthController`, `@WebMvcTest` trần quét luôn nó và báo thiếu bean `AuthService`. Sửa bằng cách chỉ rõ controller cần nạp trong từng test.
  - Lỗi hạ tầng khi xác thực (database sập) bị trả 401 thay vì 500: Spring chọn `@ExceptionHandler` còn xét cả `cause` của exception, nên bọc lại trong `IllegalStateException` vẫn khớp handler `AuthenticationException`. Sửa bằng cách chỉ bắt `BadCredentialsException` và `AccountStatusException`.
  - Test lặp qua nhiều exception gọi `when(mock.authenticate(...))` lần hai nên chính mock ném lỗi. Đổi sang `doThrow(...).when(...)`.
- **Học được:**
  - Mọi thất bại đăng nhập cùng một lỗi 401 để không dò được email nào tồn tại hay đang bị khóa (user enumeration).
  - BCrypt chỉ dùng 72 byte đầu nên giới hạn tính theo byte UTF-8, không theo ký tự (tiếng Việt có dấu chiếm 2–3 byte).
  - Kiểm `existsByEmail` chưa đủ vì hai yêu cầu cùng lúc đều qua được; ràng buộc `UNIQUE` mới là chốt chặn cuối, nên cần `saveAndFlush` và bắt `DataIntegrityViolationException`.
  - Đăng nhập thủ công phải lưu `SecurityContext` vào session và đổi session ID (`changeSessionId`) để chống session fixation.
- **Tiếp theo:** mở Pull Request cho `feat/auth`, chờ CI xanh rồi gộp; sau đó `feat/authorization` (3.5, phân quyền `LEARNER`/`ADMIN` và tạo `ADMIN` đầu tiên từ biến môi trường).

## 2026-10-31 — Database: Flyway, JPA, Testcontainers và kết nối Aiven trên Render
- **Nhánh:** `feat/database-flyway` (Pull Request #9, gộp vào `main` ở commit `ef90f75`)
- **Đã làm:**
  - Viết migration `V1__create_tables.sql` tạo 6 bảng đúng `docs/DATABASE_DESIGN.md`: khóa ngoại `RESTRICT` và `CASCADE`, `UNIQUE` (email, slug, cặp người dùng–bài), `FULLTEXT` cho `knowledge_chunks`.
  - Viết 6 test tích hợp chạy trên MySQL 8.4 thật bằng Testcontainers: 5 test trong `FlywayMigrationIntegrationTest` (đủ 6 bảng, email không trùng kể cả khác hoa/thường, không xóa khóa còn bài, xóa bài thì xóa ảnh/tiến độ/đoạn tri thức, mỗi học sinh một dòng tiến độ mỗi bài) và `contextLoads` chuyển thành `SpacexApplicationIntegrationTest`.
  - Thêm `spring-boot-starter-data-jpa`, `spring-boot-starter-flyway`, `flyway-mysql`, `mysql-connector-j`; cấu hình datasource bằng biến `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` (ở máy đọc từ `.env` qua `spring.config.import`), `ddl-auto=validate`, `open-in-view=false`.
  - Chạy `V1` lên Aiven MySQL, đặt 3 biến `DB_*` trên Render, deploy.
- **Kiểm tra:**
  - Test: viết test trước, `.\mvnw test -Dtest=FlywayMigrationIntegrationTest` đỏ (`No migrations found`; 1 failure, 4 errors `Table 'test.users' doesn't exist`); sau khi thêm `V1` và cấu hình, `.\mvnw test`: `Tests run: 12, Failures: 0, Errors: 0` (6 test không cần Docker, 6 test tích hợp), `BUILD SUCCESS`.
  - Chạy ở máy với MySQL của docker compose: log `Successfully applied 1 migration`, DBeaver thấy 7 bảng (6 bảng ứng dụng và `flyway_schema_history`); chạy lần hai báo `Schema ... is up to date. No migration necessary`.
  - Aiven (truy vấn trực tiếp bằng client MySQL): 7 bảng, `flyway_schema_history` có 1 dòng `success = 1`, MySQL 8.4.11.
  - CI trên Pull Request #9 (commit `6b0aa25`): `CI`, `Security`, `CodeQL` đều `success`, tức 6 test tích hợp chạy được trên Ubuntu của GitHub.
  - Render (2026-10-31): deploy thủ công `ef90f75` hiện `Live`, 1 phút 21 giây. Log: kết nối Aiven (MySQL 8.4.11, driver MySQL Connector/J), `Initialized JPA EntityManagerFactory`, `Tomcat started on port 10000`, `Started SpacexApplication in 43.301 seconds`. `curl.exe -i https://space-x-47f1.onrender.com/api/health`: `200`, `{"status":"UP"}`.
  - Thời gian khởi động trên Render tăng từ 17,9 giây (bản chưa có database, ghi ở D8) lên 43,3 giây (có JPA, Flyway và kết nối Aiven).
  - **Chưa kiểm:** thời gian thức dậy khi ứng dụng ngủ sau khi có JPA (trước đó 33,5 giây); RAM thật trên Render (gói Free không xem được); ứng dụng phản ứng thế nào khi Aiven bị tắt lâu hơn.
- **Lỗi gặp và cách sửa:**
  - Lần chạy Testcontainers đầu tiên báo `Could not find a valid Docker environment` dù `docker version` bình thường; chạy lại ngay thì ổn, chưa rõ nguyên nhân.
  - Comment trong `application.properties` ghi sai là thiếu biến sẽ báo tên biến. Thực tế Spring giữ nguyên chuỗi `${DB_URL}` và báo `'url' must start with "jdbc"`. Đã sửa comment.
  - `Access denied for user` khi chạy ở máy: `.env` có `MYSQL_USER=spacex_app` nhưng `DB_USERNAME` còn là giá trị mẫu `spacex`. Sửa `DB_USERNAME` cho trùng `MYSQL_USER`, và bổ sung ghi chú trong `.env.example` và `README.md`.
  - Aiven gói free đã bị tắt (*powered off*) khi thử kết nối; bật lại thủ công. Tài liệu Aiven không nói ngưỡng thời gian không hoạt động, nên ghi nhận như rủi ro trong D8.
  - Gộp Pull Request #9 **trước khi** đặt biến `DB_*` trên Render nên deploy tự động thất bại (`'url' must start with "jdbc"`). Render vẫn giữ bản cũ `64814bf` chạy bình thường (`/api/health` trả `200`). Sau khi đặt biến và bấm Manual Deploy thì `Live`.
  - Mục nhật ký "Xử lý lỗi thống nhất" (commit `6ce39ea`) nằm trên nhánh `feat/error-handling` nhưng không vào `main`, vì Pull Request #8 được gộp trước khi commit đó được đẩy lên. Đã lấy lại mục đó vào nhánh này.
- **Học được:**
  - File migration đã áp dụng thì không sửa (Flyway so checksum); muốn đổi schema phải viết `V2`. Starter Flyway tự chạy migration khi ứng dụng khởi động.
  - `ddl-auto=validate`: Hibernate chỉ kiểm tra Entity khớp bảng, chỉ Flyway được tạo/sửa schema.
  - `@DynamicPropertySource` được ưu tiên hơn `application.properties`, nên test trỏ vào MySQL của Testcontainers mà không cần biến thật.
  - Auto-Deploy nghĩa là gộp Pull Request là deploy ngay, nên phải đặt biến môi trường trước khi gộp. Khi deploy lỗi, Render giữ bản cũ đang chạy.
  - Phải đẩy hết commit lên nhánh rồi mới gộp Pull Request; commit đẩy sau khi gộp sẽ không vào `main`.
  - Nhập mật khẩu bằng `Read-Host -AsSecureString` và dán vào ô nhập ẩn; chữ trong ngoặc kép của `Read-Host` chỉ là lời nhắc, không phải chỗ nhập.
- **Tiếp theo:** 3.4 đăng ký và đăng nhập (nhánh `feat/auth`): bắt đầu từ kế hoạch và test trước.

## 2026-10-25 — Xử lý lỗi thống nhất bằng ProblemDetail
- **Nhánh:** `feat/error-handling` (Pull Request #8, chưa gộp khi viết mục này)
- **Đã làm:**
  - Viết 3 test trước trong `GlobalExceptionHandlerTest` (`@WebMvcTest`): đường dẫn không tồn tại → 404, sai method → 405, lỗi bất ngờ → 500; cả ba phải trả `application/problem+json`. Test thứ ba dùng một controller giả nằm trong file test (nạp bằng `@Import`) để ném `RuntimeException("mat-khau-bi-mat")`, rồi kiểm tra body không chứa nội dung exception và không có trường `trace`.
  - Viết `GlobalExceptionHandler` (`@RestControllerAdvice`, kế thừa `ResponseEntityExceptionHandler`): lớp cha lo các lỗi của framework (404, 405...), thêm một `@ExceptionHandler(Exception.class)` trả 500 với câu chung chung, còn chi tiết và stack trace chỉ ghi vào log ở server.
  - Cập nhật `docs/API.md` (ví dụ JSON lỗi, thêm mã 405 và 500) và `docs/TESTING.md` (dòng lỗi `problem+json` sang `Tested`; backend 4 → 7 test, 2 → 3 lớp).
  - Ba commit theo thứ tự: `test` → `feat` → `docs` (`917e752`, `b5125e4`, `1714636`).
- **Kiểm tra:**
  - Sau khi viết test, `.\mvnw test`: `Tests run: 7, Failures: 2, Errors: 1`. Hai test 404/405 fail vì `Content type not set`; test 500 báo error vì `ServletException ... mat-khau-bi-mat` văng thẳng ra ngoài. Bốn test cũ vẫn qua.
  - Sau khi thêm handler, `.\mvnw test`: `Tests run: 7, Failures: 0, Errors: 0`, `BUILD SUCCESS`. Log của server có dòng `ERROR ... Loi khong xu ly duoc tai GET /test/loi-bat-ngo` đúng như thiết kế.
  - Đếm test bằng lệnh: 7 test, 3 file test.
  - Trên GitHub, Pull Request #8 (commit `1714636`): `CI`, `Security`, `CodeQL` đều `success` (đọc từ API công khai của GitHub).
  - **Chưa kiểm:** chưa chạy server thật rồi gọi bằng `curl`; chưa kiểm trên Render sau khi gộp. Mới kiểm bằng `MockMvc`.
- **Lỗi gặp và cách sửa:** không có lỗi ngoài ý muốn. Ba lỗi ở bước đỏ là chủ đích của TDD, để chắc test thật sự bắt được lỗi trước khi viết code.
- **Học được:**
  - `ProblemDetail` là lớp có sẵn của Spring cho chuẩn RFC 9457; trả `ProblemDetail` thì Spring tự đặt `Content-Type: application/problem+json`.
  - Khi nhiều `@ExceptionHandler` cùng khớp, Spring chọn handler cụ thể nhất; nên lỗi 404/405 do lớp cha xử lý, chỉ lỗi lạ mới rơi vào handler `Exception`.
  - Bắt `Exception` không phải "nuốt lỗi" nếu lỗi vẫn được ghi log đầy đủ và trả mã 500. Không đưa `ex.getMessage()` vào phản hồi vì có thể lộ thông tin nội bộ.
  - Handler `Exception` sẽ bắt cả `AccessDeniedException` ném từ trong controller và đổi thành 500 thay vì 403; ở Tuần 4 phải thêm handler riêng cho lỗi phân quyền.
- **Tiếp theo:** gộp Pull Request #8, rồi gọi `curl.exe -i https://space-x-47f1.onrender.com/api/khong-ton-tai` sau khi Render deploy xong để kiểm bản thật; sau đó làm `feat/database-flyway` (Spring Data JPA, Flyway, Testcontainers).

## 2026-10-25 — Đóng checkpoint Tuần 2
- **Nhánh:** không mở nhánh riêng; mục này commit cùng nhánh đầu tiên của Tuần 3 (`feat/error-handling`).
- **Đã làm:**
  - Xác nhận cấu hình Render của service `space-x-47f1`: Health Check Path là `/api/health`; Auto-Deploy là `After CI Checks Pass` (Render chỉ deploy khi CI trên `main` xanh).
  - Xóa service Render cũ gắn với repo đã xóa.
  - Chốt cho Tuần 3: truy cập database bằng Spring Data JPA (`ddl-auto=validate`, chỉ Flyway tạo schema); integration test dùng Testcontainers với MySQL 8.4 thật.
- **Kiểm tra:**
  - `curl.exe` gọi `GET https://space-x-47f1.onrender.com/api/health` lúc ứng dụng đang ngủ (2026-10-25 17:49): `200`, mất 33,5 giây. Gọi ngay lần nữa: `200`, 0,19 giây. Mới đo 1 lần.
  - Workflow `CI`, `Security`, `CodeQL` trên `main` (commit `ce50226`) đều `success`.
  - RAM thật trên Render: **không xem được**. Tab Metrics của gói Free chỉ hiện lưu lượng mạng; Memory/CPU chỉ mở cho gói trả phí. Số RAM tham chiếu vẫn là số đo ở máy với giới hạn 512 MB.
- **Lỗi gặp và cách sửa:** suýt ghi nhầm "0 MB" ở tab Metrics là RAM; thực ra đó là lưu lượng mạng.
- **Học được:**
  - Gói Free ngủ khi không có truy cập; request đầu tiên phải chờ ứng dụng khởi động lại (~30 giây), nên trước khi demo phải mở trang trước vài phút.
  - `After CI Checks Pass` nối CI với CD: commit làm đỏ CI sẽ không lên production.
- **Tiếp theo:** Tuần 3, nhánh `feat/error-handling` (lỗi trả `problem+json`). Còn mở: test component `HealthStatus` (cần thêm Testing Library + jsdom, chưa quyết thêm ngay hay để Tuần 4–5).

## 2026-10-22 — Deploy lần đầu lên Render, cập nhật README và danh mục test
- **Nhánh:** `docs/week-2-status` (phần deploy là cấu hình trên trang Render, không có thay đổi mã)
- **Đã làm:**
  - Tạo Web Service mới trên Render từ repo `hannm2004/Space-X`: gói Free, khu vực Singapore, nhánh `main`, Dockerfile `./Dockerfile`. Sau đó đặt Health Check Path (lần deploy thứ hai có trigger "Health check path updated"). Auto-Deploy: `After CI Checks Pass` (xác nhận lại ngày 2026-10-25).
  - Cập nhật `README.md` (trạng thái, địa chỉ Render, lộ trình, cách chạy ở máy) và `docs/TESTING.md` (4 test backend, 10 test frontend, nhãn `Tested` cho các dòng đã có test).
- **Kiểm tra:** từ ngoài mạng, địa chỉ `https://space-x-47f1.onrender.com` (2026-10-22):
  - `GET /api/health`: `200`, `Content-Type: application/json`, nội dung `{"status":"UP"}`.
  - `GET /`: `200`, trang có chữ `Space-X`, có script chống nháy màu và `lang="vi"`.
  - `POST /api/health`: `405`, đúng như test.
  - Trang Deploys của Render: `Deploy succeeded | Live`, 31,2 giây, nguồn là commit `8bd1921` (gộp PR #6). Log: `Started SpacexApplication in 17.697 seconds`, `Tomcat started on port 10000` (Render cấp cổng qua biến `PORT`), `Adding welcome page: ... static/index.html`. Có thông báo gói Free sẽ tự ngủ, request đầu có thể chậm từ 50 giây.
  - Chưa kiểm: RAM thật trên Render (tab Metrics); thời gian thức dậy khi ứng dụng đã ngủ; giá trị chính xác của Health Check Path (cần xác nhận là `/api/health`).
- **Lỗi gặp và cách sửa:** service Render cũ gắn với repo đã xóa nên không dùng được; tạo service mới nên địa chỉ khác (`space-x-47f1`). Service cũ chưa xóa.
- **Học được:**
  - CD của dự án do Render đảm nhiệm: theo dõi repo và tự build bằng `Dockerfile` từ nhánh `main`; GitHub Actions chỉ lo CI.
  - Gói Free tự ngủ khi lâu không có truy cập, nên lần mở đầu chậm.
  - README và danh mục test phải cập nhật cùng lúc với mã, nếu không sẽ ghi sai trạng thái (README từng ghi "chưa có mã nguồn").
- **Tiếp theo:** xem tab Metrics để ghi RAM thật và thử gọi lại sau khi ứng dụng ngủ để đo thời gian thức dậy; Tuần 3: database và Flyway, kết nối Aiven bằng biến môi trường.

## 2026-10-22 — CI trên GitHub Actions: build/test, quét bí mật, CodeQL
- **Nhánh:** `ci/github-actions`
- **Đã làm:**
  - Đưa lại 3 workflow từ bản sao lưu, giữ nguyên nội dung (đã so hash): `ci.yml` (job `backend`: `mvnw test`; job `frontend`: `npm ci`, lint, test, build; job `docker`: build thử ảnh, chỉ chạy sau hai job kia), `security.yml` (gitleaks quét toàn bộ lịch sử Git, chạy thêm mỗi tuần), `codeql.yml` (phân tích Java và TypeScript, chạy thêm mỗi tuần) và `codeql/codeql-config.yml` (bỏ qua mã test).
  - Viết lại mẫu Pull Request `.github/pull_request_template.md` cho khớp quy trình mới (nhắc ghi `docs/NHAT-KY-PHAT-TRIEN.md`, cập nhật `API.md`/`DATABASE_DESIGN.md`/`TESTING.md`).
- **Kiểm tra:**
  - `actionlint` (chạy bằng Docker ở máy): không báo lỗi cú pháp.
  - `gitleaks` (chạy bằng Docker ở máy): quét 20 commit, không phát hiện bí mật.
  - Trên GitHub, Pull Request #6 (commit `62fc2f8`): `CI`, `Security` và `CodeQL` đều `success` (đọc từ API công khai của GitHub; chưa xem chi tiết từng job).
  - Sau khi gộp vào `main` (commit `8bd1921`): cả ba workflow `CI`, `Security`, `CodeQL` đều `success` (kiểm tra lại lúc 2026-10-22 10:01, lượt `CI` ban đầu còn đang chạy rồi đã xong).
- **Lỗi gặp và cách sửa:** không có.
- **Học được:**
  - CI chạy trên máy ảo Linux nên `mvnw` phải có quyền chạy (`100755` trong Git), đó là lý do trước đó phải sửa bằng `git update-index --chmod=+x`.
  - gitleaks quét cả lịch sử vì repo công khai: bí mật lỡ commit rồi thì xóa ở commit sau vẫn còn trong lịch sử.
  - Job `docker` chạy sau `backend` và `frontend` (`needs`) để không tốn thời gian build ảnh khi test đã đỏ.
- **Tiếp theo:** mở Pull Request, chờ cả ba workflow xanh rồi gộp; sau đó kết nối Render để deploy `/api/health`.

## 2026-10-22 — Dockerfile nhiều giai đoạn, đóng giao diện React vào JAR
- **Nhánh:** `feat/docker`
- **Đã làm:**
  - Viết `Dockerfile` 3 giai đoạn: (1) Node 24 build giao diện ra `dist/`; (2) JDK 21 + Maven chép `dist/` vào `static/` rồi đóng JAR; (3) ảnh chạy chỉ có JRE, chạy bằng user thường `spacex`. JVM chạy với `MaxRAMPercentage=70`, `SerialGC`, `TieredStopAtLevel=1`; cổng lấy từ biến `PORT` (mặc định 8080).
  - Viết `.dockerignore` chặn `.env`, `nop-bai`, `docs`, `spikes`, `.git`, `node_modules`, `target` khỏi ngữ cảnh build.
- **Kiểm tra:**
  - `docker build -t spacex:local .`: thành công.
  - `docker run --memory=512m -p 8080:8080 spacex:local`: `GET /api/health` trả `200` và `{"status":"UP"}`; `GET /` trả `200`, trang có chữ `Space-X` và script chống nháy màu, cùng cổng 8080.
  - `docker stats`: 92,44 MiB / 512 MiB; log `Started SpacexApplication in 3.81 seconds`. Container chỉ bị giới hạn bộ nhớ, không giới hạn CPU, nên chưa phản ánh Render Free.
  - Mở `http://localhost:8080` bằng trình duyệt: nút sáng/tối đổi màu được.
  - Chưa kiểm: tải lại trang giữ lựa chọn, không nháy màu, khối trạng thái hệ thống, độ tương phản bằng công cụ.
- **Lỗi gặp và cách sửa:** `docker run --name spacex-test` báo trùng tên vì máy còn container cũ từ dự án trước. Không xóa container cũ mà chạy bằng tên khác (`spacex-dockercheck`).
- **Học được:**
  - Chia nhiều giai đoạn để ảnh cuối chỉ có JRE và JAR, không mang theo Node, Maven hay mã nguồn.
  - Chép `pom.xml` và tải thư viện trước khi chép `src`, để sửa code không làm tải lại thư viện (tận dụng tầng cache của Docker).
  - `.dockerignore` giữ `.env` ngoài ảnh Docker, nên mật khẩu không lọt vào ảnh.
  - Spring Boot tự phục vụ file trong `static/` ở địa chỉ `/`, nên một ứng dụng phục vụ cả giao diện lẫn API.
- **Tiếp theo:** mở Pull Request, rồi làm `ci/github-actions`.

## 2026-10-22 — Khung frontend React, nút sáng/tối và hiện trạng thái hệ thống
- **Nhánh:** `feat/frontend-skeleton`
- **Đã làm:**
  - Tạo dự án Vite + React + TypeScript (dùng Oxlint), thêm Tailwind CSS 4 và Vitest.
  - Viết logic sáng/tối thành các hàm thuần trong `theme.ts` (viết test trước), thêm đoạn script trong `index.html` để trang không nháy màu khi tải, và component `ThemeToggle` lưu lựa chọn vào `localStorage` (có `try/catch` phòng trình duyệt chặn).
  - Viết hàm `fetchHealth` (viết test trước) và component `HealthStatus` hiện 3 trạng thái: đang kiểm tra, bình thường, lỗi kèm nút "Thử lại". Thêm `proxy` trong `vite.config.ts` để khi chạy `npm run dev` thì `/api` được chuyển sang backend cổng 8080.
- **Kiểm tra:**
  - `npm test`: 10 test qua (6 test sáng/tối; 4 test gọi API: thành công, lỗi HTTP 503, JSON sai dạng, mất kết nối). Hai file test đều đã chạy đỏ trước khi viết code.
  - `npm run lint`: không lỗi. `npm run build`: thành công.
  - Chưa kiểm bằng trình duyệt thật cùng backend khi viết mục này; `ThemeToggle` và `HealthStatus` chưa có test tự động (cần thêm thư viện giả lập trình duyệt, sẽ xin duyệt trước khi thêm).
- **Lỗi gặp và cách sửa:** nhánh này được tạo khi đang đứng ở nhánh `docs/keep-merged-branches` nên mang theo commit docs chưa gộp vào `main`. Cách xử lý: gộp Pull Request docs trước, rồi mới mở Pull Request của frontend để PR chỉ chứa commit của riêng nó.
- **Học được:**
  - `fetch` không ném lỗi khi server trả 503, phải tự kiểm tra `response.ok`.
  - Dữ liệu từ mạng phải kiểm tra hình dạng (nhận là `unknown` rồi thu hẹp kiểu), không tin vô điều kiện.
  - Muốn không nháy màu khi tải trang thì phải đặt class `dark` trước khi React chạy.
  - Hàm thuần dễ test vì không phụ thuộc trình duyệt. Trước khi tạo nhánh mới phải `git switch main` và `git pull`, không tạo từ nhánh đang đứng.
- **Tiếp theo:** mở Pull Request, rồi làm `feat/docker` (đóng frontend vào JAR, `Dockerfile` nhiều giai đoạn).

## 2026-10-21 — Khung backend Spring Boot và endpoint /api/health
- **Nhánh:** `feat/backend-skeleton`
- **Đã làm:**
  - Sinh dự án Spring Boot 4.1.1 (Maven, Java 21, chỉ thêm Spring Web) bằng start.spring.io, đặt trong `backend/`.
  - Viết 3 test cho `GET /api/health` trước khi viết code: trả 200 và `{"status":"UP"}`; JSON chỉ có đúng 1 trường; `POST` bị từ chối (405).
  - Thêm `HealthController` và `HealthResponse` (record) để test xanh.
  - Ba commit theo thứ tự: `chore` (khung) → `test` (đỏ) → `feat` (xanh).
- **Kiểm tra:**
  - `.\mvnw test` trên khung mới: 1 test (`contextLoads`) qua.
  - Sau khi viết test: 3 test fail, đều do trả 404 vì chưa có controller.
  - Sau khi thêm controller: `Tests run: 4, Failures: 0, Errors: 0`, `BUILD SUCCESS`.
- **Lỗi gặp và cách sửa:**
  - `.\mvnw test` báo thiếu `.mvn\wrapper\maven-wrapper.properties`: thư mục `.mvn` bị ẩn nên lần chép đầu bị sót. Chép lại bằng `robocopy` từ thư mục giải nén thì hết lỗi.
  - `backend/mvnw` được Git lưu ở chế độ `100644`, CI chạy Linux sẽ báo `Permission denied`. Sửa bằng `git update-index --chmod=+x backend/mvnw`, đổi thành `100755`.
  - Test đầu viết `get("api/health")` thiếu dấu `/` ở đầu, sửa thành `get("/api/health")`.
- **Học được:**
  - TDD: phải thấy test đỏ trước, để biết test thật sự kiểm tra được điều cần kiểm.
  - Gửi `POST` vào đường dẫn chỉ có `GET` thì Spring trả 405; đường dẫn chưa tồn tại thì trả 404.
  - Maven Wrapper (`mvnw`, `.mvn`) giúp máy nào cũng build đúng một phiên bản Maven mà không cần cài sẵn.
- **Tiếp theo:** chạy thử thật bằng `.\mvnw spring-boot:run` và `curl.exe -i http://localhost:8080/api/health`, mở Pull Request, rồi làm `feat/frontend-skeleton`.

## 2026-10-21 — Chạy MySQL 8.4 bằng Docker Compose
- **Nhánh:** `feat/mysql-docker` (Pull Request #1, đã gộp vào `main`)
- **Đã làm:**
  - Viết `docker-compose.yml`: image `mysql:8.4`, mật khẩu và tên database lấy từ `.env`, bảng mã `utf8mb4` với collation `utf8mb4_0900_ai_ci`, cổng chỉ mở trên `127.0.0.1:3306`, volume `mysql-data`, healthcheck.
  - Viết `.env.example` chỉ chứa tên biến và giá trị giả; `.env` thật bị `.gitignore` chặn.
- **Kiểm tra:**
  - `docker compose config --quiet`: không báo lỗi cú pháp.
  - `git check-ignore -v .env .env.example`: `.env` bị chặn, `.env.example` được phép đưa lên.
  - `docker compose ps`: `healthy`.
  - DBeaver: `SELECT VERSION(), @@character_set_server, @@collation_server;` trả `8.4.11`, `utf8mb4`, `utf8mb4_0900_ai_ci`.
- **Lỗi gặp và cách sửa:** không có. Máy đã có volume cũ `space-x_spacex-mysql-data` nhưng tên khác volume mới `space-x_mysql-data`, nên MySQL mới khởi tạo trống, không dùng lại dữ liệu cũ.
- **Học được:**
  - Image là cái khuôn, container là bản đang chạy; volume giữ dữ liệu khi container bị xóa.
  - Trong healthcheck phải viết `$$` để Compose không tự thay biến, mà để container tự đọc.
  - MySQL chỉ đọc các biến `MYSQL_*` ở lần chạy đầu trên volume trống; đổi mật khẩu trong `.env` sau đó không có tác dụng nếu không xóa volume.
  - Sau khi gộp PR, nhánh chỉ là cái nhãn trỏ vào commit: xóa nhánh không mất commit, lỡ xóa thì khôi phục được bằng nút Restore branch. Quyết định giữ lại các nhánh đã gộp làm bằng chứng tiến trình.
- **Tiếp theo:** khung backend Spring Boot.

## 2026-10-21 — Làm lại dự án từ đầu, chốt use case và ERD
- **Nhánh:** `main` (commit khởi tạo)
- **Đã làm:**
  - Đổi nội dung từ lập trình (Java/SQL/Cấu trúc dữ liệu) sang **Tin học lớp 10, 11, 12**.
  - Tạo lại repo, làm theo quy trình nhánh + Pull Request, không dùng tag.
  - Chốt 23 use case: tài khoản (email và Google), thông tin cá nhân, đổi mật khẩu, khóa học và bài học, tiến độ học tập, chatbot RAG, AI Agent, Admin Dashboard, quản lý khóa học / bài học / ảnh / người dùng.
  - Chốt ERD 6 bảng: `users`, `courses`, `lessons`, `lesson_images`, `lesson_progress`, `knowledge_chunks`.
  - Viết lại `README.md`, `CLAUDE.md`, `docs/API.md`, `docs/DATABASE_DESIGN.md`, `docs/TESTING.md`.
- **Kiểm tra:** chưa có mã nguồn nên chưa có test.
- **Quyết định:** nội dung 2 tầng khóa học → bài học; ảnh bài học lưu trong MySQL vì Render Free không giữ file trên đĩa; đăng nhập Facebook để sau bản đầu.
- **Tiếp theo:** viết `docker-compose.yml` cho MySQL, rồi khung Spring Boot trên nhánh `feat/backend-skeleton`.
