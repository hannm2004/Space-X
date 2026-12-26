# Danh sách API Space-X

Trạng thái (cập nhật 2026-12-24): mọi nhóm API dưới đây đã có mã nguồn và test (`Tested`) — tài khoản, khóa học và bài học, tiến độ, ghi danh và đơn hàng (chuyển khoản do Admin xác nhận, hoàn tiền, cấp quyền tay, VNPay sandbox và IPN), trợ lý AI, Admin, trang thông tin. VNPay chỉ kiểm bằng cổng giả, chưa thử với mã sandbox thật. Bản Render từng chạy các nhóm này đến 2026-12-21 rồi dừng vì Aiven ngừng gói MySQL miễn phí (D47). Từ 2026-12-26 bản web chạy lại tại https://space-x-47f1.onrender.com (Render Free, MySQL 9.7 trên Railway, D48); mới kiểm health, trang chủ, danh mục, trang khóa và trợ lý AI, chưa kiểm đăng nhập, đọc bài, tìm kiếm, mua khóa, Google. Chưa làm: yêu cầu tư vấn, xác minh email, email quên mật khẩu. Nhãn mỗi endpoint: `Planned` → `Implemented` → `Tested`.

## Quy ước chung

- Tiền tố `/api`, dữ liệu JSON, UTF-8.
- Kiểu dữ liệu gửi lên phải đúng: trường liệt kê (enum) nhận tên, không nhận số; trường số nguyên không nhận số có phần lẻ. Sai → `400`.
- **Quyền** luôn kiểm tra ở backend, không dựa vào việc ẩn nút ở frontend:
  - `Công khai`: ai cũng gọi được.
  - `Đăng nhập`: Học sinh hoặc Admin đã đăng nhập.
  - `ADMIN`: chỉ Admin.
- **Xác thực:** session cookie (`HttpOnly`, `Secure` khi chạy HTTPS, `SameSite=Lax`). Frontend và backend cùng một domain.
- **CSRF:** mọi yêu cầu `POST`/`PUT`/`PATCH`/`DELETE` phải gửi header `X-XSRF-TOKEN` lấy từ cookie `XSRF-TOKEN`; thiếu hoặc sai thì trả `403`. Mọi yêu cầu `GET` (kể cả `GET /api/health`) đều nhận cookie `XSRF-TOKEN`, nên giao diện chỉ cần gọi một `GET` trước khi ghi.
- **Session:** sau khi đăng nhập, trình duyệt giữ cookie `SESSION` (`HttpOnly`, `SameSite=Lax`, và `Secure` khi chạy sau proxy HTTPS như Render; chạy `http://localhost` ở máy thì không có `Secure`); phiên được lưu trong MySQL nên khởi động lại ứng dụng không làm mất đăng nhập.
- **Người dùng hiện tại** luôn lấy từ session. API không nhận `userId` gửi lên từ trình duyệt.
- **Phân trang:** `?page=0&size=20` (`size` tối đa 50). Trả `{ items, page, size, totalItems }`.
- **Lỗi:** định dạng `application/problem+json` (RFC 9457), không trả stack trace: `{ "type", "title", "status", "detail" }` (`Implemented` và `Tested` từ 2026-10-25, lớp `GlobalExceptionHandler`). Ví dụ lỗi không lường trước:

```json
{ "type": "about:blank", "title": "Internal Server Error", "status": 500, "detail": "Có lỗi xảy ra phía máy chủ. Vui lòng thử lại sau." }
```

Chi tiết kỹ thuật của lỗi 500 (tên exception, stack trace) chỉ ghi vào log ở server.

| Mã | Ý nghĩa |
|---|---|
| 400 | Dữ liệu không hợp lệ (kèm danh sách trường lỗi) |
| 401 | Chưa đăng nhập, hoặc đăng nhập thất bại (sai email/mật khẩu, tài khoản bị khóa: cùng một thông báo, D25) |
| 403 | Không đủ quyền hoặc thiếu CSRF token |
| 404 | Không tìm thấy, hoặc người gọi không được đọc (xem "Quyền đọc bài") |
| 409 | Xung đột: email/slug đã tồn tại, xóa khóa còn bài, đã có ghi danh hoặc đơn hàng, khóa Admin cuối cùng, không tạo hoặc không xác nhận được đơn, "Học miễn phí" cho khóa trả phí |
| 405 | Sai method (ví dụ `POST /api/health`) |
| 413 | Ảnh vượt quá 1 MB |
| 415 | Loại file ảnh không được hỗ trợ |
| 429 | Đăng nhập sai quá nhiều lần, hoặc hỏi trợ lý AI quá nhiều (kèm `Retry-After`) |
| 500 | Lỗi không lường trước ở máy chủ (không lộ chi tiết) |
| 502 / 504 | Nhà cung cấp AI lỗi / quá thời gian |

## Tài khoản

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| POST | `/api/auth/register` | Công khai | Đăng ký bằng email, vai trò `LEARNER` |
| POST | `/api/auth/login` | Công khai | Đăng nhập, tạo session |
| GET | `/oauth2/authorization/google` | Công khai | Chuyển sang Google để đăng nhập (đường dẫn mặc định của Spring Security; Google gọi lại `/login/oauth2/code/google`) |
| POST | `/api/auth/logout` | Đăng nhập | Đăng xuất, hủy session |
| GET | `/api/me` | Đăng nhập | Thông tin cá nhân: tên, email, vai trò, cách đăng nhập, ngày tham gia |
| PUT | `/api/me` | Đăng nhập | Sửa tên hiển thị |
| PUT | `/api/me/password` | Đăng nhập | Đổi mật khẩu, phải gửi kèm mật khẩu cũ. Tài khoản không có mật khẩu → 400 |

### Đăng nhập Google — `GET /oauth2/authorization/google` (D31)

- Chỉ có khi máy chủ được đặt `GOOGLE_CLIENT_ID` (và `GOOGLE_CLIENT_SECRET`); không có thì đường dẫn này và `/login/oauth2/code/google` không tồn tại. Đây là các yêu cầu `GET` chuyển hướng của trình duyệt (không phải API JSON), dùng tham số `state` của OAuth2 thay cho CSRF token. Phạm vi xin quyền: `openid email profile`.
- Luồng: trình duyệt mở `/oauth2/authorization/google` → Google → Google gọi lại `/login/oauth2/code/google` → máy chủ kiểm ID token, tìm hoặc tạo tài khoản, lưu session (cookie `SESSION` như đăng nhập mật khẩu) → chuyển về `/`.
- Chỉ nhận email Google báo đã xác minh. Tài khoản tra theo mã `sub` của Google, không theo email. Tài khoản mới: `auth_provider = GOOGLE`, `role = LEARNER`, `password_hash = NULL`, email chuẩn hóa như đăng ký (chữ thường, cắt khoảng trắng).
- Không tự liên kết với tài khoản mật khẩu cùng email (D25): bị từ chối, không tạo tài khoản mới, tài khoản cũ giữ nguyên.
- Thất bại không trả JSON mà chuyển về `/dang-nhap?loi=<mã>` (giao diện hiện câu tương ứng):

| Mã | Khi nào |
|---|---|
| `google-chua-xac-minh` | Google báo email chưa xác minh |
| `google-email-mat-khau` | Email đã đăng ký bằng mật khẩu: hãy đăng nhập bằng email và mật khẩu |
| `google-bi-khoa` | Tài khoản bị Admin khóa |
| `google-huy` | Người dùng bấm Hủy ở màn hình xin quyền của Google |
| `google-that-bai` | Mọi trường hợp còn lại (state sai, lỗi từ Google, email thuộc tài khoản Google khác, hai tab đăng nhập lần đầu cùng lúc...). Cố ý không nói rõ lý do |

- Tài khoản Google không có mật khẩu: đăng nhập bằng `POST /api/auth/login` nhận `401` chung; đổi mật khẩu → `400`; Admin đặt lại mật khẩu → `409`.

### Đăng ký — `POST /api/auth/register` (D25)

```json
{ "displayName": "Nguyễn Văn A", "email": "a@example.com", "password": "matkhau123", "confirmPassword": "matkhau123" }
```

- `displayName`, `email`, `password`, `confirmPassword` đều bắt buộc.
- `displayName`: cắt khoảng trắng đầu/cuối, không được rỗng, tối đa 100 ký tự.
- `email`: cắt khoảng trắng đầu/cuối rồi chuyển chữ thường (`Locale.ROOT`) **trước khi** kiểm tra, lưu và tra cứu; đúng định dạng, tối đa 255 ký tự; không trùng với tài khoản đã có, kể cả tài khoản Google.
- `password`: tối thiểu **8 ký tự** và tối đa **72 byte UTF-8** (giới hạn của BCrypt; tiếng Việt có dấu chiếm 2–3 byte mỗi ký tự nên số ký tự tối đa có thể ít hơn 72). **Không cắt khoảng trắng** vì khoảng trắng có thể là một phần của mật khẩu. Lưu dạng băm BCrypt.
- `confirmPassword`: backend **bắt buộc** kiểm tra khớp `password`, không khớp → `400`. Frontend có thể kiểm tra thêm cho tiện, nhưng không thay được kiểm tra ở backend. Không được lưu.
- Vai trò luôn là `LEARNER`. Nếu thân yêu cầu có trường `role` thì bị bỏ qua, không bao giờ được dùng.
- Đăng ký **không** tự đăng nhập (D24); học sinh phải gọi tiếp `/api/auth/login`.
- Kết quả: `201` thành công; `400` dữ liệu không hợp lệ (kèm danh sách trường lỗi); `409` email đã tồn tại; `403` thiếu CSRF token.

### Đăng nhập — `POST /api/auth/login` (D25)

```json
{ "email": "a@example.com", "password": "matkhau123" }
```

- `email` được cắt khoảng trắng và chuyển chữ thường (`Locale.ROOT`) giống lúc đăng ký; `password` giữ nguyên.
- Backend xác thực bằng `AuthenticationManager` của Spring Security, sau đó tạo session (cookie `HttpOnly`). Session lưu trong MySQL bằng Spring Session JDBC (từ việc 3.6) nên khởi động lại ứng dụng không làm mất đăng nhập. Yêu cầu chưa đăng nhập tới API cần đăng nhập chỉ nhận `401`, không tạo session và không nhận cookie `SESSION`.
- **Mọi đăng nhập thất bại** trả **cùng một lỗi** `401`: email không tồn tại, sai mật khẩu, tài khoản bị Admin khóa (`enabled = false`), và tài khoản Google (không có mật khẩu) đăng nhập bằng mật khẩu. Nhờ vậy không ai dò được email nào đã đăng ký hay đang bị khóa:

```json
{ "type": "about:blank", "title": "Unauthorized", "status": 401, "detail": "Email hoặc mật khẩu không chính xác" }
```

- Thành công trả `200` kèm thông tin người dùng; session đi trong cookie, **không** trả JWT hay session ID trong thân phản hồi:

```json
{ "displayName": "Nguyễn Văn A", "email": "a@example.com", "role": "LEARNER" }
```

- Kết quả: `200` thành công; `400` thiếu trường; `401` đăng nhập thất bại (các trường hợp trên); `403` thiếu CSRF token; `429` vượt giới hạn.
- **Giới hạn đăng nhập sai (D40):** trong một cửa sổ trượt 15 phút, tối đa 5 lần sai cho mỗi email (đã chuẩn hóa) và 20 lần sai cho mỗi địa chỉ IP. Vượt → `429`, header `Retry-After` (giây), `detail` = "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.", **kể cả khi lần đó gõ đúng mật khẩu**. Email có thật và email không tồn tại bị đối xử như nhau. Đăng nhập đúng thì xóa số lần sai của email đó; lỗi máy chủ không bị tính. Ba con số đổi được bằng `LOGIN_MAX_FAILURES_PER_EMAIL`, `LOGIN_MAX_FAILURES_PER_IP`, `LOGIN_FAILURE_WINDOW`.
- **Địa chỉ IP của người gọi (dùng cho cả giới hạn đăng nhập và chat):** không lấy mục đầu của `X-Forwarded-For`, vì người gọi tự đặt được phần đứng trước của header. Server đọc header từ request gốc và chỉ tin mục thứ N tính từ bên phải (do proxy nối vào), N = `TRUSTED_PROXY_HOPS`, mặc định 1 (đúng với Render). Chạy ở máy không qua proxy thì đặt 0 để bỏ qua header. Header ngắn hơn N, hoặc giá trị không phải địa chỉ IP, thì dùng địa chỉ kết nối trực tiếp.
- **Giới hạn đã biết:** bộ đếm ở trong bộ nhớ nên khởi động lại thì đếm lại từ đầu; người khác có thể cố tình gõ sai để khóa tạm một email trong 15 phút; đăng nhập bằng Google không bị ảnh hưởng. Đặt `TRUSTED_PROXY_HOPS` thiếu thì mọi người dùng bị tính chung một địa chỉ (của proxy), đặt thừa thì tin phải giá trị giả.

### Thông tin cá nhân — `/api/me` (việc 3.7)

Người dùng hiện tại luôn lấy từ session. `userId` gửi lên (đường dẫn, query hay thân yêu cầu) bị bỏ qua. Chưa đăng nhập → `401`; thiếu CSRF → `403`.

- `GET /api/me` → `200`: `{ "displayName", "email", "role", "authProvider", "createdAt" }`. Không có mật khẩu hay mã băm.
- `PUT /api/me` nhận `{ "displayName" }` (cắt khoảng trắng đầu/cuối, không rỗng, tối đa 100 ký tự) → `200` kèm thông tin mới. Chỉ tên hiển thị được sửa; `email`, `role`, `id` nếu có trong thân yêu cầu thì bị bỏ qua. `400` kèm danh sách trường lỗi nếu dữ liệu sai.
- `PUT /api/me/password` nhận `{ "currentPassword", "newPassword", "confirmNewPassword" }` → `204`, không có thân.
  - Mật khẩu mới theo luật đăng ký (D25): tối thiểu 8 ký tự, tối đa 72 byte UTF-8, không cắt khoảng trắng; `confirmNewPassword` phải khớp; **phải khác** mật khẩu hiện tại. Sai luật → `400` kèm danh sách trường lỗi (không phản hồi lại mật khẩu).
  - `currentPassword` sai → `400` (`detail`: "Mật khẩu hiện tại không đúng"). Tài khoản không có mật khẩu (đăng nhập bằng Google) → `400`.
  - Đổi mật khẩu thành công thì **hủy mọi session khác** của chính tài khoản đó (D28), giữ session đang dùng để đổi. Thiết bị khác nhận `401` ở yêu cầu kế tiếp. Đổi thất bại (`400`) không hủy session nào; session của người dùng khác không bị ảnh hưởng.

## Khóa học và bài học

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/courses` | Công khai | Danh sách khóa **đã đăng** (`PUBLISHED`), mặc định sắp theo `sort_order` rồi `id`. Mỗi khóa: `id`, `slug`, `title`, `description` (`null` nếu để trống), `coverImageUrl` (ảnh bìa khóa do Admin tải lên, dạng `/api/courses/{slug}/cover?v=<mốc thời gian>`; `null` nếu chưa có, khi đó giao diện vẽ hình mặc định theo lớp), `lessonCount` (số bài **Đã đăng** của khóa, không tính bài Nháp; `0` nếu chưa có bài), `category` (`{id, slug, name}`), `level`, `totalHours` (`0` nếu chưa nhập), `tuitionVnd` (`0` nếu chưa có học phí), `accessType` (`FREE` hoặc `PAID`). Không có khóa nào khớp → `[]`. Tham số lọc, đều tùy chọn và kết hợp được: `category` (slug nhóm; slug lạ → `[]`), `level` (`BASIC`, `ADVANCED`, `EXPERT`), `duration` (số giờ) và `price` (đồng) viết dạng khoảng `min-max` được bỏ một đầu (`20-40`, `-40`, `20-`; tối đa 10 chữ số, tính cả hai đầu); riêng `price=mien-phi` chỉ giữ khóa `FREE` (khóa `PAID` chưa có học phí không tính là miễn phí), `sort` (`price_asc`, `price_desc`; khóa trả phí chưa có học phí xếp cuối ở cả hai chiều). Giá trị sai (`level` lạ, khoảng sai dạng hoặc đầu trên nhỏ hơn đầu dưới, `sort` khác) → `400`; tham số để trống coi như không gửi |
| GET | `/api/categories` | Công khai | Nhóm chương trình `[{id, slug, name}]`, sắp theo `sort_order` rồi `id` |
| GET | `/api/courses/{slug}/cover` | Công khai | Ảnh bìa của khóa (D35): trả byte ảnh với `Content-Type` là loại do máy chủ nhận diện lúc tải lên (PNG, JPEG hoặc WebP), `Cache-Control: public, max-age=3600`, `X-Content-Type-Options: nosniff`. Công khai vì trang chủ cho khách thấy khóa học; khác ảnh trong bài (`/api/images/{id}`) vẫn cần đăng nhập. Khóa không tồn tại hoặc chưa có ảnh bìa → `404` |
| GET | `/api/courses/{slug}/lessons` | Công khai | Danh sách bài Đã đăng của khóa, sắp theo `sort_order` rồi `id`. Mỗi bài: `id`, `slug`, `title`, `summary`, `coverImageUrl` (ảnh bìa do Admin chọn, `null` nếu chưa có), `moduleId` (module chứa bài, bỏ trường nếu bài chưa gắn module); không có nội dung và không có trạng thái. Bài Nháp không bao giờ có mặt. Khóa chưa có bài đã đăng → `[]`; khóa không tồn tại hoặc `DRAFT` → `404`. Khóa `ARCHIVED`: người đăng nhập còn được học khóa đó (ghi danh `ACTIVE`, hoặc `ADMIN`) nhận đề cương; khách và người không còn quyền → `404` |
| GET | `/api/courses/{slug}/modules` | Công khai | Module (chương) của đề cương khóa, sắp theo `sort_order` rồi `id`. Mỗi module chỉ có `id`, `title`, `sortOrder` (không có mô tả). Khóa chưa có module → `[]` và trang khóa hiển thị bài phẳng. Cùng quyền xem với `/lessons`: khóa không tồn tại, `DRAFT`, hoặc `ARCHIVED` mà người xem không còn quyền → `404` |
| GET | `/api/auth/providers` | Công khai | Cho giao diện biết phương thức đăng nhập nào đã cấu hình: `{ "google": true }` khi máy chủ có `GOOGLE_CLIENT_ID`; `false` thì giao diện ẩn nút "Đăng nhập bằng Google". Không lộ giá trị cấu hình |
| GET | `/api/lessons/{slug}` | Đăng nhập | Nội dung một bài người gọi được đọc (xem "Quyền đọc bài"): `id`, `slug`, `title`, `summary`, `contentMd` (Markdown), `coverImageUrl` (`null` nếu chưa có ảnh bìa), `course` (khóa chứa bài: `slug`, `title`), `previous` và `next` (bài Đã đăng liền trước/sau trong cùng khóa theo `sort_order` rồi `id`, mỗi bài chỉ có `slug` và `title`; `null` ở bài đầu/cuối khóa; bài Nháp bị bỏ qua nên không bao giờ là bài trước/sau). Không có trạng thái, mã khóa hay người tạo. Bài không tồn tại và bài không được đọc trả **cùng một** `404` (`detail`: "Không tìm thấy bài học") nên không dò được bài nháp hay bài của khóa trả phí. Admin đọc được cả bài Nháp (khi đó `previous` và `next` là `null`). Chưa đăng nhập → `401` |
| GET | `/api/lessons?q=từ khóa&page=0&size=20` | Đăng nhập | Tìm trong các bài người gọi được đọc bằng FULLTEXT (D29), phân trang. Xem "Tìm bài" bên dưới |
| GET | `/api/images/{id}` | Đăng nhập | Ảnh thuộc bài mà người gọi được đọc. Trả chính ảnh (không phải JSON); không có ảnh hoặc không được đọc → cùng một `404`. Xem "Ảnh bài học" bên dưới |

### Quyền đọc bài (D40)

Một quy tắc duy nhất, lọc ngay trong truy vấn database (`AccessRules`), dùng cho đọc bài, ảnh bài, tìm bài, tiến độ và `searchKnowledge` của trợ lý AI:

```
Admin
HOẶC bài PUBLISHED VÀ (
      (khóa PUBLISHED VÀ khóa FREE)
   HOẶC (khóa PUBLISHED/ARCHIVED VÀ người gọi có ghi danh ACTIVE ở khóa đó)
)
```

| Nội dung | Khách | Đã đăng nhập | Đã ghi danh | Admin |
|---|---|---|---|---|
| Danh sách khóa, đề cương khóa đã đăng | Xem được | Xem được | Xem được | Xem được |
| Bài, ảnh, tiến độ của khóa miễn phí đã đăng | `401` | Xem được | Xem được | Xem được |
| Bài, ảnh, tiến độ của khóa trả phí đã đăng | `401` | `404` | Xem được | Xem được |
| Khóa đã lưu trữ (`ARCHIVED`) | `401` | `404` | Xem được | Xem được |
| Khóa nháp (`DRAFT`) | `401` | `404` | `404` | Xem được |

Loại khóa (`accessType`: `FREE` hoặc `PAID`) do Admin đặt, không suy ra từ học phí. Ghi danh nằm trong bảng `enrollments`; dòng được tạo bởi "Học miễn phí", bởi việc xác nhận đơn hàng, hoặc do migration `V7` bù cho người đã có tiến độ.

### Tìm bài — `GET /api/lessons?q=` (D29, việc 5.4)

- `q` bắt buộc, **1–200 ký tự** và không toàn khoảng trắng (thiếu, rỗng hoặc dài hơn → `400`); backend cắt khoảng trắng đầu/cuối. `page` ≥ 0 (mặc định 0), `size` 1–50 (mặc định 20); sai → `400`. Chưa đăng nhập → `401`.
- Trả `{ items, page, size, totalItems }`; mỗi phần tử `id`, `slug`, `title`, `summary`, `coverImageUrl` (như danh sách bài của khóa, **không** có nội dung hay trạng thái). Không khớp bài nào → `200` với `items: []` và `totalItems: 0` (không phải lỗi). Trang vượt quá số trang → `items: []` nhưng `totalItems` vẫn đúng.
- Chỉ trả bài người gọi được đọc, và `totalItems` cũng chỉ đếm các bài đó. Học viên không bao giờ thấy bài Nháp; Admin thấy cả bài Nháp.
- Cách tìm: chỉ mục `FULLTEXT` (`V3`) trên `title`, `summary`, `content_md` của MySQL, chế độ `NATURAL LANGUAGE`. Kết quả xếp theo độ liên quan giảm dần, rồi `id`. Từ khóa được bind tham số, không ghép vào câu SQL.
- Hành vi cần biết (đã kiểm bằng test trên MySQL thật):
  - **Nhiều từ nghĩa là "ít nhất một từ"**, không phải "đủ mọi từ"; bài chứa nhiều từ hơn xếp trước.
  - **Không phân biệt dấu** (collation `utf8mb4_0900_ai_ci`): gõ không dấu vẫn tìm được, nhưng các từ chỉ khác dấu là một từ, ví dụ "nổi" khớp cả "nội".
  - InnoDB **bỏ qua từ ngắn hơn 3 ký tự** (và danh sách stopword tiếng Anh): từ khóa chỉ gồm từ ngắn không ra kết quả (vẫn `200`, rỗng).
  - Các ký tự `+ - * " ( ) < > ~ @ % _` trong từ khóa không có nghĩa đặc biệt.

## Tiến độ học tập

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/me/progress` | Đăng nhập | Tiến độ từng khóa: số bài hoàn thành / tổng, %, bài "Học tiếp" |
| PUT | `/api/me/progress/lessons/{lessonId}` | Đăng nhập | Ghi nhận `{ "status": "IN_PROGRESS" }` khi mở bài, hoặc `{ "status": "COMPLETED" }` khi bấm "Hoàn thành bài" |
| DELETE | `/api/me/progress/courses/{courseId}` | Đăng nhập | Học lại khóa: xóa tiến độ của chính mình trong khóa đó |

Ghi nhận tiến độ dùng `PUT` riêng, không ghi ngầm trong `GET /api/lessons/{slug}`, vì `GET` phải an toàn (không làm thay đổi dữ liệu). `PUT` gọi nhiều lần cho cùng một kết quả (idempotent), và không hạ bài `COMPLETED` về `IN_PROGRESS`.

Phản hồi (CP5.5, đã có test):

`GET /api/me/progress` → `200`, mảng mỗi khóa **người gọi được học** một phần tử, theo `sort_order` của khóa (Admin thấy mọi khóa):

```json
[{ "courseId": 7, "courseSlug": "tin-hoc-10", "courseTitle": "Tin học 10",
   "completedLessons": 1, "totalLessons": 2, "percent": 50,
   "continueLesson": { "id": 5, "slug": "mang-may-tinh-va-internet", "title": "Mạng máy tính và Internet" } }]
```

- Chỉ tính bài `PUBLISHED`: Admin ẩn một bài thì `totalLessons`, `completedLessons` và `percent` tự tính lại. `percent` làm tròn xuống nên chỉ bằng 100 khi hoàn thành hết; khóa chưa có bài đã đăng cho `0`.
- `continueLesson` là bài `IN_PROGRESS` xem gần nhất; không có thì bài đầu tiên (theo `sort_order`) chưa hoàn thành; là `null` khi khóa chưa có bài đã đăng hoặc đã học xong hết.

`PUT /api/me/progress/lessons/{lessonId}` với thân `{ "status": "IN_PROGRESS" | "COMPLETED" }` → `200` `{ "lessonId": 4, "status": "COMPLETED" }`. `status` trả về là trạng thái **thật sau khi ghi**: gửi `IN_PROGRESS` cho bài đã `COMPLETED` vẫn nhận lại `COMPLETED`, nên giao diện dựa vào kết quả này. `completedAt` giữ nguyên từ lần hoàn thành đầu.
- `404` khi bài không tồn tại **hoặc người gọi không được đọc** (cùng một thông báo, không dò được bài bị khóa); `400` khi `status` thiếu, sai hoặc viết thường, hoặc `lessonId` không phải số; `401` chưa đăng nhập; `403` thiếu CSRF.
- Các trường khác trong thân (`userId`, `completedAt`...) bị bỏ qua: người dùng lấy từ session, thời điểm do máy chủ quyết định.
- Hai yêu cầu đầu tiên đến cùng lúc (bấm đúp, hai tab) đều trả `200` và chỉ có một dòng (ràng buộc `UNIQUE(user_id, lesson_id)`).

`DELETE /api/me/progress/courses/{courseId}` → `204` không có thân; `404` khi khóa không tồn tại hoặc người gọi không được học khóa đó (nháp, trả phí chưa ghi danh, ghi danh đã bị thu hồi), nên tiến độ cũ được giữ. Chỉ xóa dòng của người gọi thuộc các bài trong khóa đó (kể cả bài nháp), không đụng tiến độ của người khác hay của khóa khác; gọi khi chưa học gì vẫn `204`.

## Ghi danh và đơn hàng (D40)

Mọi endpoint dưới đây cần đăng nhập (khách → `401`); yêu cầu ghi cần CSRF (thiếu → `403`). Người mua lấy từ session.

| Method | Đường dẫn | Mô tả |
|---|---|---|
| POST | `/api/courses/{slug}/enroll` | "Học miễn phí": khóa đang đăng và `FREE`. `204`, bấm lại vẫn `204` và không thêm dòng; ghi danh đã thu hồi được mở lại. `409` khóa trả phí; `404` khóa không tồn tại, nháp hoặc đã lưu trữ |
| GET | `/api/me/courses` | "Khóa học của tôi": ghi danh còn hiệu lực ở khóa đang đăng hoặc đã lưu trữ, mới nhất trước. Mỗi phần tử: `courseId`, `courseSlug`, `courseTitle`, `accessType`, `source` (`FREE`, `ORDER`, `ADMIN`, `MIGRATION`) |
| POST | `/api/orders` | Tạo đơn: `{ "courseId": 7 }`. `201` đơn mới (kèm `Location`); `200` trả lại đơn đang chờ của khóa đó; `404` khóa không đăng; `409` khóa miễn phí, đã có quyền học, hoặc chưa có học phí. Giá do server lấy từ khóa, trường thừa bị bỏ qua |
| GET | `/api/orders` | Đơn của chính mình, mới nhất trước |
| GET | `/api/orders/{code}` | Một đơn của chính mình; đơn của người khác và mã không tồn tại cùng `404` |
| GET | `/api/payments/options` | Cổng VNPay sandbox có bật không: `{ "vnpay": true/false }`. Giao diện ẩn nút khi `false` |
| POST | `/api/orders/{code}/vnpay` | Tạo đường dẫn trả tiền VNPay cho đơn đang chờ của chính mình: `{ "url": "https://..." }`, hạn 15 phút riêng. Số tiền lấy từ đơn. `404` đơn của người khác hoặc không có; `409` đơn không còn chờ; `503` cổng chưa bật |
| GET | `/api/payments/vnpay/ipn?vnp_...` | **Công khai** (VNPay gọi, không có session; là GET nên không dính CSRF). Kiểm chữ ký HMAC-SHA512, mã cửa hàng và số tiền; chỉ khi hợp lệ và giao dịch thành công mới đổi đơn sang `PAID`, ghi `payments` (`VNPAY`), `payment_events` và cấp ghi danh. Trả `{ "RspCode", "Message" }`: `00` thành công (kể cả giao dịch thất bại đã ghi nhận), `01` không có đơn, `02` đơn đã xác nhận hoặc thông báo lặp, `04` sai số tiền, `97` sai chữ ký. Trang "return" chỉ để hiển thị, không đổi trạng thái |
| GET | `/api/admin/orders?status=&q=&needsRefund=&page=0&size=20` | Chỉ `ADMIN`. `q` tìm theo mã đơn hoặc email; `needsRefund=true` chỉ đơn có tiền cần hoàn. Trả `{ items, page, size, totalItems }`, mỗi đơn có `id`, `code`, `status`, `amountVnd`, `courseId`, `courseTitle`, `userEmail`, `userDisplayName`, `createdAt`, `expiresAt`, `paidAt`, `needsRefund` |
| POST | `/api/admin/orders/{id}/confirm` | Chỉ `ADMIN`: đã thấy tiền trong sao kê. `{ "reference": "mã giao dịch" }` (bắt buộc, tối đa 100 ký tự). `200` đơn thành `PAID`, ghi `payments`, `payment_events` và cấp ghi danh trong cùng một transaction; `404`; `409` đơn không ở trạng thái xác nhận được hoặc mã giao dịch đã ghi |

Đơn trả cho người mua:

```json
{ "code": "SXABCDEFGH", "status": "PENDING_PAYMENT", "amountVnd": 350000,
  "courseId": 7, "courseSlug": "excel", "courseTitle": "Excel",
  "createdAt": "2026-11-29T01:00:00Z", "expiresAt": "2026-11-30T01:00:00Z", "paidAt": null,
  "transfer": { "bankName": "NGAN HANG THU NGHIEM", "accountNumber": "0000000000",
                "accountName": "TRUNG TAM TIN HOC SPACE-X", "amountVnd": 350000,
                "content": "SXABCDEFGH", "qrPayload": "000201..." } }
```

- Trạng thái: `PENDING_PAYMENT` → `PAID`, hoặc `EXPIRED` sau 24 giờ (kiểm khi đọc hoặc tạo đơn); `EXPIRED` vẫn xác nhận được vì tiền về muộn vẫn cấp quyền. `REFUNDED` do Admin hoàn tiền (xem "Quản trị").
- `transfer` chỉ có khi đơn đang chờ. `qrPayload` là chuỗi VietQR do server tạo; giao diện tự vẽ mã QR, không gọi dịch vụ ngoài. Tài khoản nhận mặc định là hư cấu (biến `PAYMENT_*`).
- Tiền về khi người mua đã có quyền (trả hai lần) được ghi với `needsRefund = true`. Trả trùng chỉ được phát hiện khi là hai đơn khác nhau: xác nhận lại một đơn đã `PAID` trả `409` và không ghi gì; khoản chuyển dư đó Admin xử lý ngoài hệ thống.

## Trợ lý AI

### Hỏi trợ lý — `POST /api/agent/ask` (công khai)

Một khung chat cho cả câu hỏi về khóa học và câu hỏi kiến thức (RAG đi qua công cụ `searchKnowledge`). Khách dùng được, **vẫn bắt buộc CSRF**. Server không lưu và không log nội dung hội thoại.

```json
// Yêu cầu
{ "message": "Mạng LAN là gì?",
  "history": [ { "role": "user", "content": "..." }, { "role": "assistant", "content": "..." } ] }

// Phản hồi 200
{ "answer": "Mạng cục bộ (LAN) là mạng có phạm vi nhỏ [1].",
  "grounded": true,
  "citations": [ { "n": 1, "title": "Mạng máy tính và Internet — Internet là gì?", "path": "/bai/mang-may-tinh-va-internet-co-ban#muc-internet-la-gi" } ],
  "cards": [],
  "toolCalls": [ { "name": "searchKnowledge" } ] }
```

`path` của đoạn bài học và trang thông tin kèm `#muc-…` để nhảy đúng mục (đoạn mở đầu trang thì không kèm; trang `/chinh-sach-bao-mat` luôn không kèm). Model chính lỗi hoặc quá thời gian thì cả lượt được hỏi lại bằng model dự phòng `GEMINI_FALLBACK_MODEL` (mặc định `gemini-3.5-flash-lite`; đặt rỗng hoặc trùng model chính thì không dự phòng và log khởi động có cảnh báo).

| Trường | Quy tắc |
|---|---|
| `message` | Bắt buộc, cắt khoảng trắng, 1–500 ký tự |
| `history` | Tùy chọn, tối đa 6 lượt, mỗi lượt 1–1000 ký tự, `role` chỉ `user` hoặc `assistant`. Đưa cho mô hình như ngữ cảnh do người dùng gửi, không phải chỉ dẫn |
| `grounded` | `true` khi câu trả lời trích dẫn ít nhất một nguồn được truy xuất thật trong lượt này. Không thì `answer` là câu "không tìm thấy" cố định, kể cả khi mô hình đã viết gì khác |
| `citations` | Chỉ những số `[n]` trỏ tới nguồn đã truy xuất; số lạ bị xóa khỏi `answer` |
| `cards` | Thẻ khóa do server dựng từ database (`slug`, `title`, `path`, `accessType`, `tuitionVnd`), tối đa 5; có trích dẫn khóa nào thì chỉ gồm các khóa đó |

**Giới hạn số câu (cửa sổ trượt một giờ):** 20 câu mỗi phiên (`CHAT_LIMIT_PER_SESSION_PER_HOUR`), 60 câu mỗi địa chỉ IP (`CHAT_LIMIT_PER_IP_PER_HOUR`) và 300 câu cho cả hệ thống (`CHAT_LIMIT_GLOBAL_PER_HOUR`). Tổng của cả hệ thống là chốt chặn hạn mức nhà cung cấp AI khi giới hạn theo địa chỉ bị né. Khách chưa có phiên chỉ bị tính theo địa chỉ và cả hệ thống, và yêu cầu của khách **không tạo phiên** trong MySQL. Quá giới hạn của riêng mình: "Bạn đã hỏi quá nhiều lần…"; hết lượt của cả hệ thống: "Trợ lý đang có quá nhiều lượt hỏi…". Địa chỉ IP xác định như ở mục đăng nhập (`TRUSTED_PROXY_HOPS`). Lần bị từ chối không được tính.

Mã lỗi: `400` dữ liệu sai; `403` thiếu CSRF; `429` quá số câu mỗi giờ (của phiên, của địa chỉ IP hoặc của cả hệ thống, kèm `Retry-After`); `502` nhà cung cấp AI lỗi hoặc chưa cấu hình; `504` quá thời gian.

### Công cụ của Agent (chỉ đọc, đúng 3 công cụ, D41)

| Công cụ | Tham số | Kết quả |
|---|---|---|
| `searchCourses` | `keyword` (tối đa 100 ký tự), `level`, `maxTuitionVnd`, `limit` (1–5, mặc định 5), đều tùy chọn | Khóa **đã đăng** khớp, kèm `totalFound`; học phí thật, khóa `FREE` ghi "Miễn phí" |
| `getCourseDetail` | `slug` (bắt buộc) | Thông tin công khai và đề cương (tên bài đã đăng, không có nội dung) |
| `searchKnowledge` | `query` (1–200 ký tự), `limit` (1–5, mặc định 3) | Đoạn bài học **người hỏi được đọc** (đúng "Quyền đọc bài") và mục của các trang thông tin công khai (thanh toán, liên hệ, tóm tắt chính sách). Khách chỉ nhận trang thông tin, không nhận đoạn bài học nào |

Xếp hạng (D43): BM25 trên âm tiết đã bỏ dấu và cặp âm tiết, tiêu đề tính gấp ba, bỏ từ để hỏi; đoạn phải trùng ít nhất 2 từ khác nhau của câu hỏi. Không dùng FULLTEXT cho chatbot.

An toàn: tên lạ hoặc tham số sai trả lỗi cho mô hình; tối đa 4 vòng gọi công cụ, 4 công cụ mỗi vòng, 25 giây mỗi lời gọi AI, 45 giây cả lượt; số điện thoại và email trong câu hỏi và lịch sử bị che trước khi gửi; không đưa tên, email, tiến độ hay đơn hàng vào lời nhắc; kết quả công cụ không bao giờ nằm trong chỉ dẫn hệ thống. Giới hạn đổi được bằng biến môi trường (`.env.example`).

## Quản trị (chỉ `ADMIN`)

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/admin/dashboard` | Số người dùng, bài học, học tập và số liệu bán hàng. Xem "Tổng quan" bên dưới |
| GET | `/api/admin/categories` | Nhóm chương trình kèm `courseCount`, sắp theo `sortOrder` rồi `id` |
| POST | `/api/admin/categories` | `{ "slug", "name", "sortOrder" }` (slug cùng quy tắc với slug khóa, tối đa 100; tên tối đa 150; thứ tự không âm). `201`; `400`; `409` slug trùng |
| PUT | `/api/admin/categories/{id}` | Sửa nhóm. `200`; `400`; `404`; `409` slug trùng nhóm khác |
| DELETE | `/api/admin/categories/{id}` | `204`; `404`; `409` nhóm còn khóa |
| GET | `/api/admin/enrollments?courseId=&status=&q=&page=0&size=20` | Ghi danh, mới nhất trước; `q` tìm theo email hoặc tên. Mỗi phần tử: `id`, `userEmail`, `userDisplayName`, `courseId`, `courseTitle`, `status` (`ACTIVE`, `REVOKED`), `source`, `grantedByName`, `createdAt` |
| POST | `/api/admin/enrollments` | Cấp tay: `{ "email", "courseId" }`. Ghi người cấp từ session, nguồn `ADMIN`, mở lại dòng đã thu hồi. `201`; `404` không có người dùng hoặc khóa; `409` đã có quyền hoặc khóa còn nháp |
| POST | `/api/admin/enrollments/{id}/revoke` | Thu hồi quyền, giữ tiến độ học. `200`; `404`; `409` đã thu hồi, hoặc quyền mua bằng đơn còn trạng thái đã thanh toán (dùng hoàn tiền) |
| POST | `/api/admin/orders/{id}/refund` | Admin đã chuyển trả tiền: `{ "reference": "mã giao dịch" }` (bắt buộc, tối đa 100). Đơn `PAID` thành `REFUNDED`, ghi `payment_events`; quyền nguồn `ORDER` bị thu hồi nếu người mua không còn đơn `PAID` nào khác của khóa; còn đơn `PAID` khác mà đơn vừa hoàn không phải khoản thừa thì đúng một đơn thừa cùng khóa thôi có `needsRefund` (không hoàn hai lần cho một khoản); tiến độ giữ nguyên; không gọi API ngân hàng. `200`; `400`; `404`; `409` đơn chưa thanh toán hoặc đã hoàn |
| GET | `/api/admin/courses` | Danh sách khóa cho trang quản trị, sắp theo `sortOrder` rồi `id`. Mỗi khóa: `id`, `slug`, `title`, `description` (`null` nếu để trống), `sortOrder`, `status`, `tuitionVnd`, `categoryId`, `level`, `totalHours`, `accessType`, `coverImageUrl` (`null` nếu chưa có ảnh bìa). Khác `GET /api/courses` (công khai: chỉ khóa đã đăng, không có `sortOrder`). Chưa có khóa nào → `[]`. Xem "Khóa học (Admin)" bên dưới |
| POST | `/api/admin/courses` | Tạo khóa. `201` kèm khóa vừa tạo; `400` dữ liệu sai (kèm `errors`); `409` slug trùng. Xem "Khóa học (Admin)" bên dưới |
| PUT | `/api/admin/courses/{id}` | Sửa khóa. `200`; `400`; `404` không có khóa; `409` slug trùng với khóa khác |
| DELETE | `/api/admin/courses/{id}` | Xóa khóa. `204`; `404`; `409` khóa còn bài (kể cả bài Nháp), đã có học viên ghi danh hoặc đã có đơn hàng. Ảnh bìa của khóa bị xóa theo (`CASCADE`) |
| POST | `/api/admin/courses/{id}/cover` | Đặt ảnh bìa khóa (D35). `multipart/form-data`, phần tên `file`. Mỗi khóa một ảnh: đặt ảnh mới thì thay ảnh cũ. `200` kèm `{ "coverImageUrl": "/api/courses/{slug}/cover?v=..." }`; `404` không có khóa; `413` ảnh lớn hơn 1 MB; `415` không phải PNG, JPEG hoặc WebP (nhận diện bằng nội dung tệp, không tin đuôi tệp hay `Content-Type` do trình duyệt khai báo). Khách → `401`, học sinh → `403`, thiếu CSRF → `403` |
| DELETE | `/api/admin/courses/{id}/cover` | Bỏ ảnh bìa khóa. `204` (cũng `204` khi khóa chưa có ảnh); `404` không có khóa |
| GET | `/api/admin/lessons` | Mọi bài kể cả Nháp; lọc `?courseId=&status=`, phân trang. Xem "Bài học (Admin)" bên dưới |
| GET | `/api/admin/lessons/{id}` | Chi tiết một bài để sửa (kể cả Nháp), có `contentMd`. `404` nếu không có |
| POST | `/api/admin/lessons` | Tạo bài, luôn là `DRAFT`, người tạo lấy từ session. `201`; `400`; `404` không có khóa; `409` slug trùng |
| PUT | `/api/admin/lessons/{id}` | Sửa bài (có thể chuyển sang khóa khác), không đổi trạng thái và người tạo. `200`; `400`; `404` (bài hoặc khóa); `409` |
| PATCH | `/api/admin/lessons/{id}/status` | Đăng (`PUBLISHED`) hoặc ẩn (`DRAFT`): `{ "status": "PUBLISHED" }`. `200`; `400`; `404` |
| DELETE | `/api/admin/lessons/{id}` | Xóa bài (kèm ảnh, tiến độ, đoạn tri thức của bài). `204`; `404` |
| GET | `/api/admin/courses/{courseId}/modules` | Module của khóa kèm `contentMd` (mô tả), sắp theo `sortOrder` rồi `id`. `404` không có khóa |
| POST | `/api/admin/courses/{courseId}/modules` | `{ "title", "contentMd", "sortOrder" }` (tên bắt buộc, tối đa 200; mô tả tối đa 5000, bỏ trống được; thứ tự không âm). `201`; `400`; `404` không có khóa |
| PUT | `/api/admin/modules/{id}` | Sửa tên, mô tả, thứ tự (không đổi khóa). `200`; `400`; `404` |
| DELETE | `/api/admin/modules/{id}` | `204`; `404`. Các bài của module **không bị xóa**, chỉ bỏ gán (`lessons.module_id` thành `NULL`) |
| GET | `/api/admin/lessons/{id}/images` | Danh sách ảnh của bài (không kèm dữ liệu ảnh). `200`; `404` không có bài |
| POST | `/api/admin/lessons/{id}/images` | Tải ảnh lên (`multipart/form-data`, phần tên `file`; PNG/JPEG/WebP; tối đa 1 MB); trả `{ "id", "url" }` để chèn vào Markdown. `201`; `400` thiếu phần `file`; `404` không có bài; `413` quá 1 MB; `415` không phải ảnh hợp lệ |
| PUT | `/api/admin/images/{id}/cover` | Đặt ảnh làm ảnh bìa của bài (tự bỏ ảnh bìa cũ của bài đó, ảnh của bài khác không bị đụng tới). `204`; `404` |
| DELETE | `/api/admin/images/{id}/cover` | Bỏ ảnh bìa (ảnh vẫn còn). `204`; `404` |
| DELETE | `/api/admin/images/{id}` | Xóa ảnh. `204`; `404` |
| GET | `/api/admin/users` | Danh sách người dùng, tìm theo email/tên (`?q=`), phân trang. Xem "Người dùng (Admin)" bên dưới |
| PATCH | `/api/admin/users/{id}/status` | Khóa/mở: `{ "enabled": false }`. `200` kèm người dùng; `400`; `404`; `409` tự khóa mình hoặc khóa Admin cuối cùng. Khóa xong thì mọi session của người đó bị xóa |
| POST | `/api/admin/users/{id}/reset-password` | Đặt mật khẩu tạm và trả về **một lần** để Admin báo cho học sinh; không ghi mật khẩu vào log. `200`; `404`; `409` tự đặt lại cho mình hoặc tài khoản Google. Mọi session của người đó bị xóa |
| POST | `/api/admin/knowledge/reindex` | Dựng lại toàn bộ đoạn tri thức của mọi bài (`200` `{ "lessons", "chunks" }`). Bình thường không cần: tạo, sửa, xóa bài cập nhật chỉ mục ngay, và bài chưa có đoạn được chia khi ứng dụng khởi động. Quyền đọc đoạn lọc lúc truy vấn, nên bài Nháp cũng được chia đoạn |

### Tổng quan (Admin) — `GET /api/admin/dashboard`

```json
{
  "users": { "total": 12, "newLast7Days": 3 },
  "lessons": { "total": 7, "draft": 2, "published": 5 },
  "courses": [{ "courseId": 1, "slug": "tin-hoc-10", "title": "Tin học 10", "draft": 1, "published": 3 }],
  "learning": { "activeLearners": 4, "completedLessons": 9 },
  "sales": {
    "revenueVnd": 1300000, "revenueLast30DaysVnd": 800000,
    "orders": { "pending": 1, "paid": 3, "expired": 2, "refunded": 1 },
    "needsRefund": 1, "activeEnrollments": 6,
    "daily": [{ "date": "2026-11-29", "revenueVnd": 800000, "orders": 2 }],
    "topCourses": [{ "courseId": 1, "title": "Excel thực hành", "orders": 2, "revenueVnd": 1000000 }],
    "recentOrders": [{ "code": "SXABCDEFGH", "courseTitle": "Excel thực hành", "amountVnd": 500000, "status": "PAID", "createdAt": "2026-11-29T01:00:00Z" }]
  }
}
```

- `sales`: `revenueVnd` là tổng tiền các đơn **đang** ở trạng thái `PAID` (đơn đã hoàn không tính; đơn trả thừa chờ hoàn vẫn tính tới khi hoàn). `daily` đúng 14 phần tử theo giờ Việt Nam, cũ nhất trước. `topCourses` và `recentOrders` tối đa 5, không kèm thông tin người mua. Trước khi đếm, đơn quá hạn được chuyển `EXPIRED`.

- Chỉ có số tổng hợp, không có email hay tên của ai. `401` chưa đăng nhập, `403` không phải `ADMIN`; chỉ cho `GET`.
- `users.total`: mọi tài khoản (kể cả Admin và tài khoản bị khóa). `users.newLast7Days`: tài khoản tạo từ đúng 7 ngày trước giờ gọi trở đi.
- `lessons`: đếm cả bài Nháp. `courses`: mỗi khóa một dòng theo thứ tự hiển thị (`sort_order`, rồi `id`), kể cả khóa chưa có bài (hai số bằng 0).
- `learning.activeLearners`: số **học sinh** (`LEARNER`) có ít nhất một dòng tiến độ, tức đã mở hoặc đã hoàn thành một bài. `learning.completedLessons`: số dòng tiến độ `COMPLETED` của học sinh. Quản trị viên đọc thử bài không được tính.

### Khóa học (Admin) — `GET`, `POST`, `PUT`, `DELETE /api/admin/courses`

`GET /api/admin/courses` trả mảng khóa (`id`, `slug`, `title`, `description`, `sortOrder`, `status`, `tuitionVnd`, `categoryId`, `level`, `totalHours`, `coverImageUrl`, `accessType`) sắp theo `sortOrder` rồi `id`. Có endpoint riêng vì `GET /api/courses` (công khai) không có `sortOrder` mà form sửa khóa cần giá trị hiện tại. Khách → `401`, học sinh → `403`. Mục dưới mô tả thân của `POST` và `PUT`:

```json
{ "slug": "tin-hoc-10", "title": "Tin học 10", "description": "Chương trình lớp 10", "sortOrder": 1,
  "status": "PUBLISHED", "tuitionVnd": 1500000 }
```

- `status`: tùy chọn, `DRAFT`, `PUBLISHED` hoặc `ARCHIVED` (gửi bằng tên; gửi số → `400`). `tuitionVnd`: tùy chọn, số nguyên đồng từ 0 đến 1000000000 (có phần lẻ → `400`); 0 là chưa có học phí. **Bỏ trống một trong hai khi sửa thì giữ giá trị cũ**; khi tạo thì là `DRAFT` và 0.
- Chỉ khóa `PUBLISHED` hiện ở `GET /api/courses`; `GET /api/courses/{slug}/lessons` mở thêm khóa `ARCHIVED` cho người còn được học. `status` cũng quyết định ai đọc được bài (xem "Quyền đọc bài"), nhưng **chưa ảnh hưởng** tới ảnh bìa khóa (trang quản trị dùng chung đường dẫn đó).
- `accessType`: tùy chọn, `FREE` hoặc `PAID` (gửi bằng tên; gửi số → `400`). Bỏ trống khi sửa thì giữ giá trị cũ; khi tạo thì là `PAID`.
- `categoryId`, `level` (`BASIC`, `ADVANCED`, `EXPERT`), `totalHours` (0–10000): tùy chọn, cùng quy tắc bỏ trống. Khi tạo mà bỏ trống thì vào nhóm đứng đầu danh sách (chưa có nhóm nào → `409`), `BASIC`, 0 giờ. `categoryId` không tồn tại → `404` "Không tìm thấy nhóm khóa học", khóa không đổi.

- `slug`: bắt buộc, tối đa 100 ký tự, chỉ chữ thường không dấu, số và dấu gạch ngang giữa các từ (`tin-hoc-10`; không nhận `Tin-Hoc`, `tin_hoc`, `-tin`, `tin--hoc`).
- `title`: bắt buộc, tối đa 200 ký tự. `description`: tùy chọn, tối đa 500 ký tự; chỉ có khoảng trắng thì lưu `null`. `sortOrder`: bắt buộc, số nguyên không âm.
- `slug` và `title` được cắt khoảng trắng hai đầu trước khi kiểm tra.
- Trả về (`201` khi tạo, `200` khi sửa): `id`, `slug`, `title`, `description`, `sortOrder`, `status`, `tuitionVnd`, `categoryId`, `level`, `totalHours`, `coverImageUrl`, `accessType`.
- `PUT` được đổi `slug`; giữ nguyên slug của chính khóa đó không bị tính là trùng. Đổi slug làm đường dẫn cũ `/api/courses/{slug}/lessons` ngừng hoạt động.
- Lỗi `409` có ba câu khác nhau, đều không lặp lại dữ liệu người gửi: "Slug khóa học đã tồn tại", "Không xóa được khóa học còn bài học" và "Không xóa được khóa học đã có học viên ghi danh". Slug trùng được chặn hai lần: kiểm tra trước ở service, và ràng buộc `UNIQUE` của database cho trường hợp hai Admin cùng gửi một lúc. Khóa còn bài được chặn bằng kiểm tra trước và khóa ngoại `RESTRICT`.
- `401` khi chưa đăng nhập, `403` với học sinh hoặc khi thiếu CSRF token. `id` trong đường dẫn không phải số → `400` với `detail` cố định "Tham số trong đường dẫn không hợp lệ" (áp dụng cho mọi endpoint có tham số số trong đường dẫn).

### Bài học (Admin) — `/api/admin/lessons`

Tạo và sửa dùng cùng một body:

```json
{ "courseId": 2, "slug": "may-tinh-la-gi", "title": "Máy tính là gì", "summary": "Tóm tắt", "contentMd": "# Máy tính\n\nNội dung Markdown", "sortOrder": 1 }
```

- `courseId`: bắt buộc, số dương, phải là khóa đang tồn tại (không có → `404` "Không tìm thấy khóa học").
- `slug`: bắt buộc, tối đa 150 ký tự, cùng quy tắc với slug khóa (chữ thường không dấu, số, gạch ngang giữa các từ). **Duy nhất trên toàn bộ bài**, không chỉ trong một khóa: trùng → `409` "Slug bài học đã tồn tại".
- `title`: bắt buộc, tối đa 200. `summary`: tùy chọn, tối đa 500, chỉ khoảng trắng thì lưu `null`. `sortOrder`: bắt buộc, không âm.
- `contentMd`: bắt buộc nhưng được là chuỗi rỗng, tối đa 100000 ký tự. **Không bị cắt khoảng trắng** (khoảng trắng đầu dòng có nghĩa trong Markdown). `slug` và `title` được cắt khoảng trắng hai đầu.
- `moduleId`: tùy chọn, số dương. Module phải thuộc **đúng khóa** `courseId` của bài; module không có hoặc của khóa khác → `404` "Không tìm thấy module" (không phân biệt hai trường hợp để không dò được module khóa khác). Bỏ trống hoặc không gửi nghĩa là bài không thuộc module nào, kể cả khi sửa (`PUT` thay toàn bộ nên gửi thiếu `moduleId` là bỏ gán).
- Không có `status` và `createdBy` trong body: bài mới luôn là `DRAFT`, người tạo lấy từ session. Nếu trình duyệt gửi hai trường này thì bị bỏ qua.
- Trả về một bài: `id`, `courseId`, `slug`, `title`, `summary`, `contentMd`, `status`, `sortOrder` (không có người tạo).
- `GET /api/admin/lessons?courseId=&status=&page=0&size=20`: `status` là `DRAFT` hoặc `PUBLISHED`; bỏ trống bộ lọc nghĩa là không lọc. Trả `{ items, page, size, totalItems }`, mỗi phần tử gồm `id`, `courseId`, `slug`, `title`, `summary`, `status`, `sortOrder`, `moduleId` (bỏ trường nếu bài chưa gắn module; không có `contentMd`). Sắp theo `courseId`, `sortOrder`, `id`. `page` ≥ 0, `size` từ 1 đến 50; ngoài khoảng đó hoặc `courseId`/`status` sai kiểu → `400`. Trang vượt quá cuối trả `items` rỗng, không phải lỗi.
- Đăng bài (`PATCH .../status` sang `PUBLISHED`) là điều kiện cần để học viên thấy bài (còn phụ thuộc khóa, xem "Quyền đọc bài"); ẩn bài (`DRAFT`) làm bài biến mất khỏi danh sách công khai và `GET /api/lessons/{slug}` trả `404`. Giá trị `status` ngoài hai trị trên hoặc thiếu → `400`.
- Xóa bài kéo theo ảnh, tiến độ học và đoạn tri thức của bài (`ON DELETE CASCADE`); người dùng và khóa học không bị ảnh hưởng. Khóa chỉ xóa được sau khi hết bài (xem mục khóa học).
- Mọi endpoint, kể cả `GET`, chỉ `ADMIN` gọi được: khách → `401`, học sinh → `403` (bài nháp không lộ cho học sinh); ghi mà thiếu CSRF token → `403`.

### Người dùng (Admin) — `/api/admin/users`

- `GET /api/admin/users?q=&page=0&size=20`: trả `{ items, page, size, totalItems }`, mỗi phần tử gồm `id`, `email`, `displayName`, `role`, `authProvider`, `enabled`, `createdAt`; **không có** mã băm mật khẩu. Sắp theo `id` giảm dần (mới đăng ký đứng đầu). `q` tìm một phần email hoặc tên, không phân biệt hoa thường và dấu (collation của MySQL), tối đa 100 ký tự; `%` và `_` được hiểu là chữ thường. `page` ≥ 0, `size` từ 1 đến 50; ngoài khoảng đó hoặc sai kiểu → `400`.
- `PATCH /api/admin/users/{id}/status`, thân `{ "enabled": true|false }` (thiếu trường hoặc sai kiểu → `400`): trả người dùng sau khi đổi. Khóa lại tài khoản đã khóa (hoặc mở tài khoản đang mở) không phải lỗi. Hai lý do `409` có câu riêng: "Không thể tự khóa tài khoản của chính mình" và "Không thể khóa Admin cuối cùng còn hoạt động". Mở khóa không bao giờ bị chặn.
- `POST /api/admin/users/{id}/reset-password`: trả `{ id, email, temporaryPassword }`, kèm `Cache-Control: no-store`. Mật khẩu tạm gồm 16 ký tự (chữ hoa, chữ thường, số; bỏ `0 O 1 l I` cho dễ đọc), sinh bằng `SecureRandom`; database chỉ lưu mã băm BCrypt. Đặt lại cho tài khoản đang bị khóa vẫn được và không tự mở khóa. `409` khi tự đặt lại cho mình (dùng `PUT /api/me/password`) hoặc tài khoản Google (không có mật khẩu).
- Người thực hiện lấy từ session, không nhận từ thân yêu cầu. Chỉ `ADMIN` gọi được: khách → `401`, học sinh → `403`; ghi mà thiếu CSRF token → `403`. `id` không phải số → `400`; không có người dùng → `404` "Không tìm thấy người dùng".
- Sau khi khóa hoặc đặt lại mật khẩu thành công, backend xóa **mọi** session của người bị tác động (khác với đổi mật khẩu, nơi session hiện tại được giữ), nên họ phải đăng nhập lại.
- **Giới hạn đã biết:** hai Admin khóa nhau cùng một lúc có thể cùng qua kiểm tra "Admin cuối cùng" vì chưa có khóa dòng trong database; chấp nhận ở quy mô đồ án.

### Ảnh bài học — `/api/admin/lessons/{id}/images`, `/api/admin/images/{id}`, `/api/images/{id}`

- **Tải lên:** `POST /api/admin/lessons/{id}/images`, `Content-Type: multipart/form-data`, phần tên `file`. Trả `201` `{ "id": 7, "url": "/api/images/7" }`; chèn `![mô tả](/api/images/7)` vào `contentMd` của bài.
- **Kiểm tra nội dung thật, không tin trình duyệt:** loại ảnh được nhận diện từ **chữ ký byte và phần đầu tệp**, không dựa vào đuôi tệp hay `Content-Type` khai báo. Chỉ nhận PNG, JPEG, WebP. Từ chối (`415` "Chỉ nhận ảnh PNG, JPEG hoặc WebP hợp lệ"): HTML, SVG (có thể chứa script), GIF, tệp thực thi, tệp rỗng, tệp có chữ ký đúng nhưng phần còn lại là rác hoặc bị cụt, WebP sai cấu trúc RIFF, và ảnh có cạnh nào **lớn hơn 4096 điểm ảnh** (chặn "bom giải nén": ảnh nén vài KB nhưng rộng hàng chục nghìn điểm ảnh). Loại lưu và trả về (`Content-Type` khi xem) là loại do ứng dụng nhận diện.
- **Kích thước:** tối đa 1 MB (1.048.576 byte) mỗi tệp. Vượt → `413` "Ảnh vượt quá 1 MB", được chặn ở hai tầng: cấu hình `spring.servlet.multipart.max-file-size=1MB` (request tổng tối đa 2 MB) và kiểm tra lại trong `ImageService`.
- **Tên tệp** chỉ để hiển thị: bỏ phần đường dẫn (`../../etc/passwd.png` → `passwd.png`, cả `/` lẫn `\`), bỏ ký tự điều khiển, tối đa 255 ký tự; thiếu hoặc rỗng thì đặt `image.png`/`image.jpg`/`image.webp` theo loại thật. Tên này không bao giờ được dùng làm đường dẫn tệp (ảnh nằm trong MySQL).
- **Xem ảnh:** `GET /api/images/{id}` yêu cầu đăng nhập (khách → `401`). Ảnh theo đúng quyền đọc của bài chứa nó (xem "Quyền đọc bài"); ảnh không được xem và ảnh không tồn tại trả **cùng một** `404` "Không tìm thấy ảnh". Admin xem được mọi ảnh. Khi bài hoặc khóa đổi trạng thái, quyền xem ảnh đổi theo ngay. Phản hồi có `X-Content-Type-Options: nosniff` và `Cache-Control: private, max-age=3600`.
- **Danh sách:** `GET /api/admin/lessons/{id}/images` → `[ { id, fileName, contentType, sizeBytes, url, cover } ]` sắp theo `id`, không có dữ liệu ảnh; `cover` cho biết ảnh có đang là ảnh bìa của bài không.
- **Ảnh bìa (D33):** mỗi bài tối đa một ảnh bìa. `PUT /api/admin/images/{id}/cover` đặt (tự bỏ ảnh bìa cũ cùng bài), `DELETE /api/admin/images/{id}/cover` bỏ. Ảnh bìa được dùng ở: danh sách bài của khóa, kết quả tìm kiếm và đầu trang bài (qua `coverImageUrl`, dạng `/api/images/{id}`). Xóa ảnh bìa thì bài tự hết ảnh bìa. Ảnh vẫn chỉ xem được khi đã đăng nhập (khách thấy `coverImageUrl` nhưng tải ảnh nhận `401`, nên giao diện không vẽ ảnh bìa cho khách).
- **Xóa:** xóa một ảnh bằng `DELETE /api/admin/images/{id}`; xóa bài kéo theo toàn bộ ảnh của bài (`ON DELETE CASCADE`). Chưa có giới hạn số ảnh mỗi bài.
- Chỉ `ADMIN` được tải lên, liệt kê, xóa (khách → `401`, học sinh → `403`, thiếu CSRF → `403`).

## Trang thông tin

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/site/pages/{slug}` | Công khai | Trang `huong-dan-thanh-toan`, `lien-he` hoặc `chinh-sach` (tóm tắt, cho chatbot): `{ slug, title, path, contentMd }`. Slug khác → `404`. Nội dung nằm trong ứng dụng, chatbot trả lời từ cùng nội dung đó |

## Hệ thống

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/health` | Công khai | Kiểm tra sống (cho Render, và cho script khởi động ở máy). Chỉ trả `{"status":"UP"}`, không lộ thông tin cấu hình |

## Ghi chú

- Giới hạn tần suất của trợ lý AI (mặc định 20 câu mỗi phiên và 60 câu mỗi IP trong một giờ) chưa dựa trên hạn mức thật của nhà cung cấp AI.
- Danh sách này cập nhật cùng nhánh khi cài đặt từng endpoint.
