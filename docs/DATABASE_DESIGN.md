# Thiết kế cơ sở dữ liệu Space-X

Trạng thái (cập nhật 2026-12-24): **9 migration** `V1`–`V9` (file trong `src/backend/src/main/resources/db/migration/`), kiểm bằng test tích hợp trên MySQL 8.4 (Testcontainers). Schema thật tạo bằng Flyway; khi viết hoặc sửa migration phải cập nhật file này trong cùng nhánh. Không sửa migration đã chạy (Flyway kiểm checksum). Bản nháp thiết kế 2.0 (lớp, đăng ký, chứng nhận, ưu đãi) đã bỏ khỏi file này vì D40 loại các bảng đó; nội dung nằm trong lịch sử Git.
Hệ quản trị: MySQL 8.4, `utf8mb4`, collation `utf8mb4_0900_ai_ci` (so sánh không phân biệt hoa/thường và dấu). Môi trường: Docker ở máy (MySQL 8.4); bản web từ 2026-12-26 dùng MySQL 9.7 trên Railway ở Singapore, kết nối TLS, database mới nạp bằng `scripts/seed-sample-data.ps1` (10 khóa, 52 bài). Trước đó production dùng Aiven đến 2026-12-21 rồi Aiven ngừng gói miễn phí (D47).

## 1. Sơ đồ ERD hiện hành (V6–V9)

Các bảng thêm từ `V6` đến `V9`. Bảng nền của `V1`–`V5` (`users`, `courses`, `lessons`, `lesson_images`, `lesson_progress`, `knowledge_chunks`, `course_covers`, phiên đăng nhập) vẽ ở mục 1b; hai sơ đồ nối với nhau qua `users`, `courses` và `lessons`. Chỉ vẽ cột chính và quan hệ; chi tiết cột ở mục 7a–7d.

```mermaid
erDiagram
    CATEGORIES ||--o{ COURSES : "gồm"
    COURSES ||--o{ COURSE_MODULES : "chia module"
    COURSE_MODULES |o--o{ LESSONS : "chứa bài (ON DELETE SET NULL)"
    USERS ||--o{ ENROLLMENTS : "có quyền học"
    COURSES ||--o{ ENROLLMENTS : "được ghi danh"
    USERS ||--o{ ORDERS : "mua"
    COURSES ||--o{ ORDERS : "được mua"
    ORDERS ||--o{ PAYMENTS : "được trả bởi"
    ORDERS ||--o{ PAYMENT_EVENTS : "nhật ký"

    CATEGORIES {
        bigint id PK
        varchar slug UK
        varchar name
        int sort_order
    }
    COURSES {
        bigint id PK
        bigint category_id FK
        varchar code UK
        enum access_type "FREE | PAID (V7)"
        enum status "DRAFT | PUBLISHED | ARCHIVED"
        bigint tuition_vnd
    }
    COURSE_MODULES {
        bigint id PK
        bigint course_id FK
        int sort_order
        varchar title
        text content_md
    }
    ENROLLMENTS {
        bigint id PK
        bigint user_id FK
        bigint course_id FK
        enum status "ACTIVE | REVOKED"
        enum source "FREE | ORDER | ADMIN | MIGRATION"
        bigint granted_by "chỉ khi ADMIN"
    }
    ORDERS {
        bigint id PK
        varchar code UK
        bigint user_id FK
        bigint course_id FK
        bigint amount_vnd "giá chốt lúc tạo"
        enum status "PENDING_PAYMENT | PAID | EXPIRED | REFUNDED"
        datetime expires_at
    }
    PAYMENTS {
        bigint id PK
        bigint order_id FK
        enum method "VIETQR | VNPAY"
        varchar reference "UNIQUE cùng method"
        boolean needs_refund
    }
    PAYMENT_EVENTS {
        bigint id PK
        bigint order_id "có thể rỗng"
        enum source "ADMIN | VNPAY"
        varchar result
    }
```

## 1b. Sơ đồ ERD bảng nền (V1–V5)

```mermaid
erDiagram
    USERS ||--o{ LESSONS : "tạo"
    COURSES ||--o{ LESSONS : "gồm"
    LESSONS ||--o{ LESSON_IMAGES : "chứa"
    USERS ||--o{ LESSON_PROGRESS : "có"
    LESSONS ||--o{ LESSON_PROGRESS : "được học"
    LESSONS ||--o{ KNOWLEDGE_CHUNKS : "được chia thành"

    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash "NULL nếu tạo bằng Google"
        varchar display_name
        enum role "LEARNER | ADMIN"
        enum auth_provider "LOCAL | GOOGLE"
        varchar provider_id "NULL nếu LOCAL"
        boolean enabled "false = bị khóa"
        datetime created_at
        datetime updated_at
    }
    COURSES {
        bigint id PK
        varchar slug UK "vd: tin-hoc-10"
        varchar title "vd: Tin học 10"
        varchar description
        int sort_order
        datetime created_at
        datetime updated_at
    }
    LESSONS {
        bigint id PK
        bigint course_id FK
        bigint created_by FK
        varchar slug UK
        varchar title
        varchar summary
        mediumtext content_md
        enum status "DRAFT | PUBLISHED"
        int sort_order
        datetime created_at
        datetime updated_at
    }
    LESSON_IMAGES {
        bigint id PK
        bigint lesson_id FK
        varchar file_name
        varchar content_type "image/png | image/jpeg | image/webp"
        int size_bytes "tối đa 1 MB"
        mediumblob data
        datetime created_at
    }
    LESSON_PROGRESS {
        bigint id PK
        bigint user_id FK
        bigint lesson_id FK
        enum status "IN_PROGRESS | COMPLETED"
        datetime last_viewed_at
        datetime completed_at "NULL nếu chưa xong"
    }
    KNOWLEDGE_CHUNKS {
        bigint id PK
        bigint lesson_id FK
        int chunk_index
        varchar heading
        text content
    }
```

Bảng lưu session (Spring Session JDBC, từ việc 3.6) và bảng lịch sử migration của Flyway do framework tự tạo, không vẽ trong ERD.

## 2. Mô tả bảng

Bảng nền của `V1`–`V5`. Bảng và cột thêm từ `V6` đến `V9` mô tả ở mục 7a–7d.

| Bảng | Vai trò | Ràng buộc chính |
|---|---|---|
| `users` | Tài khoản học sinh và quản trị | `email` duy nhất; mật khẩu băm BCrypt, không bao giờ lưu rõ; `password_hash` NULL với tài khoản tạo bằng Google; `enabled = false` là bị khóa |
| `courses` | Khóa học (từ `V6` có nhóm, mã, loại, giá; xem mục 7a, 7b) | `slug` duy nhất để dùng trong URL |
| `course_covers` | Ảnh bìa khóa học (`V5`, D35), tách bảng để danh sách khóa không tải dữ liệu ảnh | Khóa chính chính là `course_id` nên mỗi khóa tối đa một ảnh do database giữ (đặt ảnh mới là ghi đè dòng cũ); cột `content_type`, `size_bytes`, `data` (`MEDIUMBLOB`), `updated_at` (dùng làm mốc `?v=` trong đường dẫn ảnh); chỉ PNG/JPEG/WebP, tối đa 1 MB (kiểm bằng nội dung file như ảnh bài học). Khác ảnh bài học: ảnh bìa khóa **công khai** vì trang chủ hiện cho khách |
| `lessons` | Bài học viết bằng Markdown | Thuộc đúng một khóa; `created_by` là Admin tạo bài; chỉ bài `PUBLISHED` hiện với học sinh và được đưa vào chỉ mục tìm kiếm |
| `lesson_images` | Ảnh chèn trong bài; cột `is_cover` (`V4`, D33) đánh dấu ảnh bìa | Thuộc đúng một bài; mỗi bài tối đa một ảnh `is_cover = 1` (do `ImageService` giữ, không có ràng buộc UNIQUE); chỉ PNG/JPEG/WebP, tối đa 1 MB (kiểm ở backend bằng nội dung file, không chỉ dựa vào đuôi) |
| `lesson_progress` | Tiến độ của một học sinh với một bài | Cặp `(user_id, lesson_id)` duy nhất: mỗi học sinh có đúng một dòng cho mỗi bài |
| `knowledge_chunks` | Các đoạn nhỏ cắt từ bài, dùng cho chatbot | `(lesson_id, chunk_index)` duy nhất; chỉ mục `FULLTEXT(heading, content)`; là dữ liệu **dẫn xuất**, luôn dựng lại được từ `lessons` |

## 3. Quan hệ và quy tắc xóa

| Quan hệ | Kiểu | Khi xóa bản ghi cha |
|---|---|---|
| `courses` → `lessons` | 1–N | `RESTRICT`: không xóa khóa còn bài (API trả 409) |
| `courses` → `course_covers` | 1–1 | `CASCADE`: xóa khóa thì xóa ảnh bìa |
| `users` → `lessons` (`created_by`) | 1–N | Không xóa người dùng, chỉ khóa tài khoản |
| `lessons` → `lesson_images` | 1–N | `CASCADE`: xóa bài thì xóa ảnh |
| `lessons` → `lesson_progress` | 1–N | `CASCADE` |
| `users` → `lesson_progress` | 1–N | Không xóa người dùng |
| `lessons` → `knowledge_chunks` | 1–N | `CASCADE` |

- `users` và `lessons` có quan hệ **nhiều–nhiều** (một học sinh học nhiều bài, một bài được nhiều học sinh học). `lesson_progress` là bảng trung gian tách nó thành hai quan hệ 1–N và mang thêm dữ liệu riêng (trạng thái, thời điểm).
- **Không xóa người dùng** vì sẽ mất tác giả của bài học và lịch sử học. Khóa tài khoản là đủ và hoàn tác được.

## 4. Chỉ mục

| Bảng | Chỉ mục | Mục đích |
|---|---|---|
| `users` | `UNIQUE(email)`, `UNIQUE(auth_provider, provider_id)` | Đăng nhập, chống trùng tài khoản. MySQL cho phép nhiều dòng NULL trong chỉ mục UNIQUE nên tài khoản `LOCAL` (provider_id NULL) không xung đột |
| `courses` | `UNIQUE(slug)` | Tra theo URL |
| `lessons` | `UNIQUE(slug)`, `(course_id, status, sort_order)`, `FULLTEXT ft_lessons_title_summary_content (title, summary, content_md)` (`V3`) | Danh sách bài theo khóa; tìm bài `GET /api/lessons?q=` (D29). Độ liên quan tính chung cho cả ba cột |
| `lesson_progress` | `UNIQUE(user_id, lesson_id)` | Chống trùng; cột đầu là `user_id` nên cũng dùng được khi lấy tiến độ của một học sinh |
| `knowledge_chunks` | `UNIQUE(lesson_id, chunk_index)`, `FULLTEXT(heading, content)` | Dựng lại đoạn. Từ D43 chatbot xếp hạng trong Java nên chỉ mục FULLTEXT này không còn dùng; giữ vì không sửa migration đã chạy |

## 5. Quy tắc nghiệp vụ gắn với dữ liệu

**Tiến độ học tập**
- Mở một bài: chưa có dòng thì tạo `IN_PROGRESS`; đã có thì cập nhật `last_viewed_at`. Bài đã `COMPLETED` **không bị hạ** về `IN_PROGRESS` khi mở lại.
- Bấm "Hoàn thành bài": `status = COMPLETED`, ghi `completed_at`.
- % của một khóa = số bài `COMPLETED` đang ở trạng thái `PUBLISHED` / tổng số bài `PUBLISHED` của khóa. Admin ẩn một bài thì % tự tính lại.
- "Học tiếp": bài `IN_PROGRESS` có `last_viewed_at` mới nhất; nếu không có thì bài `PUBLISHED` đầu tiên (theo `sort_order`) chưa `COMPLETED`.
- "Học lại khóa": xóa các dòng `lesson_progress` của học sinh đó thuộc các bài trong khóa.

**Ảnh bài học**
- Chèn vào bài bằng Markdown: `![mô tả ảnh](/api/images/{id})`. Ai xem được bài thì xem được ảnh của bài đó.
- Chatbot chỉ đọc chữ, nên phần mô tả ảnh trong ngoặc vuông phải viết rõ nghĩa.

**Tài khoản**
- Đăng nhập Google: chỉ chấp nhận email Google báo đã xác minh. **Không tự liên kết** với tài khoản mật khẩu (D25). Tài khoản được tra theo `provider_id` = mã `sub` của Google (không theo email, vì email có thể đổi). Chưa có thì tạo mới với `auth_provider = GOOGLE`, `role = LEARNER`, `password_hash = NULL`, `provider_id = sub`; đã có thì đăng nhập vào tài khoản đó. Email đã thuộc tài khoản `LOCAL` thì không đăng nhập và không tạo thêm được (cột `email` là `UNIQUE`): chuyển về `/dang-nhap?loi=google-email-mat-khau` (D31).
- Đổi mật khẩu chỉ áp dụng cho tài khoản có mật khẩu.
- Tài khoản bị khóa không đăng nhập được, kể cả qua Google. Đăng nhập bằng email trả `401` chung, không báo "bị khóa" (D25). Admin không tự khóa chính mình và không khóa được Admin cuối cùng.
- Admin đầu tiên được tạo khi ứng dụng khởi động, từ biến môi trường `ADMIN_EMAIL` và `ADMIN_PASSWORD`, chỉ khi chưa có Admin nào.
- Hai bảng `SPRING_SESSION` và `SPRING_SESSION_ATTRIBUTES` (migration `V2`) do Spring Session quản lý, lưu phiên đăng nhập; không thuộc ERD 6 bảng của ứng dụng và không có khóa ngoại tới `users`. `PRINCIPAL_NAME` là email, nới lên 255 ký tự cho khớp `users.email`. Tên bảng viết hoa vì thư viện truy vấn đúng tên này.
- Đăng ký bằng email (D25): `auth_provider = LOCAL`, `provider_id = NULL`, `role = LEARNER`, `enabled = TRUE`. `password_hash` lưu chuỗi BCrypt (60 ký tự, vừa cột `VARCHAR(255)`). `confirmPassword` không có cột nào.
- Email được cắt khoảng trắng đầu/cuối và chuyển chữ thường (`Locale.ROOT`) trước khi lưu và trước mọi truy vấn theo email. Việc này làm trong ứng dụng, không dựa riêng vào collation `_ai_ci`.
- Giới hạn cột: `email` 255 ký tự, `display_name` 100 ký tự (cắt khoảng trắng, không rỗng). Backend phải kiểm tra trước khi lưu để không gặp lỗi tràn cột của MySQL.
- Mật khẩu: tối thiểu 8 ký tự, tối đa 72 byte UTF-8, **không cắt khoảng trắng**. Phải đếm **byte**, không đếm ký tự, vì BCrypt chỉ dùng 72 byte đầu và ký tự tiếng Việt có dấu chiếm nhiều byte.
- Tài khoản `GOOGLE` có `password_hash = NULL`: đăng nhập bằng mật khẩu nhận cùng lỗi `401` chung như sai mật khẩu. Email đã thuộc tài khoản Google thì đăng ký bằng email trả `409` (cột `email` là `UNIQUE` cho mọi `auth_provider`).

## 6. Chia đoạn (chunking) và trích dẫn

(Cài đặt ngày 2026-11-29, `Tested`.)

1. Khi một bài được tạo hoặc sửa, trong **một transaction** với việc ghi bài: xóa các đoạn cũ của bài đó rồi tạo đoạn mới. Bài có sẵn chưa có đoạn được chia khi ứng dụng khởi động.
2. Cắt theo tiêu đề Markdown (`#` đến `######`, bỏ qua dấu `#` trong khối mã). Mục dài hơn 1200 ký tự thì cắt tiếp theo đoạn văn. Ảnh chỉ giữ chú thích.
3. Mỗi đoạn lưu `heading` (tiêu đề mục; phần mở đầu dùng tên bài) để hiển thị.
4. **Trích dẫn** gồm tên bài, tên mục và đường dẫn tới bài (chưa nhảy tới đúng mục).
5. Mọi bài đều được chia đoạn, kể cả bài Nháp. Quyền đọc đoạn lọc ngay trong truy vấn bằng cùng quy tắc đọc bài, nên đổi trạng thái bài hay loại khóa không cần dựng lại chỉ mục. Xóa bài thì đoạn bị xóa theo (`CASCADE`).

## 6b. Ghi chú về migration V1

- Thời gian dùng `DATETIME(6)` (độ chính xác micro giây); `updated_at` tự cập nhật bằng `ON UPDATE`.
- Mỗi bảng đặt rõ `utf8mb4` + `utf8mb4_0900_ai_ci`, không phụ thuộc cấu hình mặc định của máy chủ (Aiven, Docker, CI cùng một kết quả).
- `users.email` so sánh không phân biệt hoa/thường nhờ collation `_ai_ci`: `A@x.com` và `a@x.com` là một.
- `knowledge_chunks.heading` là `NOT NULL`: đoạn không có tiêu đề mục (phần mở đầu bài) sẽ dùng tiêu đề bài khi chia đoạn ở Tuần 7.
- Số lượng ảnh, loại ảnh, dung lượng 1 MB chưa có ràng buộc ở database (kiểm ở backend theo nội dung file, như đã thiết kế).

## 6c. Ghi chú về migration V2 và V3

- `V2` tạo `SPRING_SESSION` và `SPRING_SESSION_ATTRIBUTES` cho Spring Session JDBC (xem mục 5, phần Tài khoản).
- `V3` (D29) thêm chỉ mục FULLTEXT cho `lessons`. Thêm chỉ mục lên bảng đã có dữ liệu khiến InnoDB dựng lại bảng (Flyway cảnh báo "rebuilding table to add column FTS_DOC_ID"); bình thường với bảng nhỏ, cần để ý nếu bảng lớn. InnoDB bỏ qua từ ngắn hơn 3 ký tự và từ trong danh sách stopword tiếng Anh; collation `_ai_ci` làm các từ chỉ khác dấu thành một từ.
- Bảng `lesson_progress` (tiến độ học) và cột `users.enabled` (khóa tài khoản) đã có từ `V1`, nên CP5.5 và CP5.6 không cần migration mới.

## 7. Quyết định để lại cho các tuần sau

| Vấn đề | Lựa chọn | Chốt ở |
|---|---|---|
| Lưu session ở đâu | (a) bộ nhớ: mất hết khi Render cho ứng dụng ngủ, người dùng bị đăng xuất; (b) Spring Session JDBC lưu vào MySQL. **Chọn (b)**: ở việc 3.4 dùng session trong bộ nhớ (chấp nhận mất session khi khởi động lại), chuyển sang Spring Session JDBC ở việc 3.6 cùng migration `V2` tạo bảng session (D24, D25) | Chốt (việc 3.6) |
| Nội dung Markdown có chứa HTML không | Không cho HTML thô để tránh XSS; frontend chỉ render Markdown đã lọc | Chốt (CP5.2: `react-markdown` không bật HTML thô, chỉ cho ảnh `/api/images/{id}`; `MarkdownContent.test.tsx` 12 test) |
| Dung lượng | Aiven free có 1 GB đĩa; ảnh giới hạn 1 MB mỗi ảnh, theo dõi tổng dung lượng | Tuần 4 |

## 7a. Migration `V6`: danh mục khóa (D38, D39)

File `V6__create_course_catalog.sql` (`Tested`). Từ đây không sửa file này nữa.

| Thay đổi | Chi tiết |
|---|---|
| Bảng `categories` | Nhóm chương trình: `slug` duy nhất, `name`, `sort_order`. `V6` tạo nhóm `khoa-cho-thieu-nien` cho 31 bài Tin học cũ; `V9` chuyển các khóa đó sang nhóm "Tin học phổ thông" rồi xóa nhóm cũ |
| `courses` thêm cột | `category_id` (khóa ngoại `RESTRICT`: không xóa nhóm còn khóa), `code` duy nhất, `level` (`BASIC`, `ADVANCED`, `EXPERT`), `course_type` (`SHORT`, `LONG`), `total_hours`, `sessions`, `tuition_vnd BIGINT` (`CHECK >= 0`, đồng, số nguyên), `overview_md`, `audience_md`, `outcomes_md`, `assessment_md`, `status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`). Khóa có sẵn lúc migrate được đặt `PUBLISHED` |
| Chỉ mục | `(category_id, status, sort_order)`; `FULLTEXT (title, description)` cho `courses` |
| Bảng `course_modules` | `course_id` (`CASCADE`), `sort_order`, `title`, `content_md`; chỉ mục `(course_id, sort_order)` |
| Bảng `course_faqs`, `site_images`, `banners` | Có trong `V6` nhưng **ứng dụng không dùng** (tìm trong `src/main` không thấy lớp Java nào trỏ tới). Giữ nguyên vì không sửa migration đã chạy |

## 7b. Migration `V7`: tự học trực tuyến và quyền đọc (D40)

File `V7__add_access_rules.sql` (`Tested` 2026-11-27).

| Thay đổi | Chi tiết |
|---|---|
| `courses.access_type` | `ENUM('FREE','PAID') NOT NULL DEFAULT 'PAID'`. Mặc định `PAID` để quên đặt thì khóa bị đóng. Khóa đang có bài lúc migrate được đổi sang `FREE` |
| `lessons.module_id` | `BIGINT NULL`, khóa ngoại tới `course_modules` (`ON DELETE SET NULL`). Từ Giai đoạn 6 (2026-12) đã có API và giao diện Admin (`/api/admin/courses/{id}/modules`, trang Module); database vẫn không kiểm module và bài cùng một khóa, việc kiểm nằm ở `AdminLessonService` |
| Bảng `enrollments` | `user_id`, `course_id`, `status` (`ACTIVE`, `REVOKED`), `source` (`FREE`, `ORDER`, `ADMIN`, `MIGRATION`), `granted_by`, `created_at`, `updated_at` |
| Ràng buộc | `UNIQUE(user_id, course_id)`; `CHECK`: `source = 'ADMIN'` thì phải có `granted_by`; ba khóa ngoại đều chặn xóa (người dùng, khóa, người cấp) |
| Bù quyền | Mỗi cặp người dùng và khóa đã có `lesson_progress` được một dòng `ACTIVE`, `source = 'MIGRATION'` |

Quy tắc quyền đọc dùng bảng này được mô tả ở `docs/API.md`, mục "Quyền đọc bài".

## 7c. Migration `V8`: đơn hàng và thanh toán (D40)

File `V8__create_orders_payments.sql` (`Tested` 2026-11-29). Thời điểm do ứng dụng ghi theo giờ UTC.

| Bảng | Cột chính | Ràng buộc |
|---|---|---|
| `orders` | `code`, `user_id`, `course_id`, `amount_vnd` (giá chốt lúc tạo), `status` (`PENDING_PAYMENT`, `PAID`, `EXPIRED`, `REFUNDED`), `expires_at`, `paid_at` | `code` duy nhất; cột sinh `pending_course_id` cùng chỉ mục duy nhất `(user_id, pending_course_id)` giữ đúng một đơn đang chờ cho mỗi người và khóa; số tiền dương; đơn `PAID`/`REFUNDED` phải có `paid_at`; khóa ngoại chặn xóa người dùng và khóa |
| `payments` | `order_id`, `method` (`VIETQR`, `VNPAY`), `amount_vnd`, `reference`, `confirmed_by`, `needs_refund`, `paid_at` | `(method, reference)` duy nhất nên một giao dịch chỉ ghi một lần; chuyển khoản phải có người xác nhận. `needs_refund` là "còn phải hoàn": bật khi tiền về lúc người mua đã có quyền, tắt khi đơn gốc cùng khóa đã được hoàn |
| `payment_events` | `order_id` (có thể rỗng), `source` (`ADMIN`, `VNPAY`), `result`, `reference`, `amount_vnd`, `actor_id` | Nhật ký chỉ thêm; sự kiện của Admin phải có `actor_id` |

## 7d. Migration `V9`: chín lĩnh vực (D42)

File `V9__create_domain_categories.sql` (`Tested` 2026-12-06 trên MySQL 8.4 bằng Testcontainers). Chỉ là migration dữ liệu, không đổi cấu trúc bảng.

| Bước | Chi tiết |
|---|---|
| Thêm nhóm | `INSERT IGNORE` 9 lĩnh vực theo thứ tự hiển thị 1–9: Tin học văn phòng, Lập trình, Thiết kế web, Đồ họa đa phương tiện, Phân tích dữ liệu, Trí tuệ nhân tạo ứng dụng, Mạng máy tính và hệ thống, Kiểm thử phần mềm, Tin học phổ thông. `INSERT IGNORE` để chạy lại hay đã có sẵn slug không lỗi |
| Chuyển khóa | Mọi khóa còn nằm ở nhóm cũ `khoa-cho-thieu-nien` chuyển sang `tin-hoc-pho-thong` (31 bài Tin học cũ) |
| Xóa nhóm cũ | `DELETE` nhóm `khoa-cho-thieu-nien` chỉ khi không còn khóa nào trỏ tới (Admin có thể đã sửa hay thêm khóa vào nhóm đó trên production) |
