# Hướng dẫn cài đặt và chạy Space-X trên Windows

Dành cho người **chưa biết dự án**. Làm lần lượt từng bước; mỗi bước có lệnh cần gõ, kết quả mong đợi và cách kiểm tra.
Tài khoản đăng nhập để thử nằm trong file `ThongTinDoAn.txt` kèm bài nộp (không đưa lên GitHub).

## 0. Cần cài trước

| Phần mềm | Phiên bản | Kiểm tra bằng lệnh | Kết quả mong đợi |
|---|---|---|---|
| Docker Desktop | bản mới, đang **chạy** (trạng thái "Engine running") | `docker version` | có cả mục `Client` và `Server` |
| JDK | **21** | `java -version` | dòng đầu có `21` |
| Node.js | 24 (đã thử với 24.21) | `node -v` | `v24...` |

Cần có Internet ở lần chạy đầu (Maven và npm tải thư viện). Không cần cài Maven: dự án có sẵn `mvnw`.
Mở **Windows PowerShell** cho mọi lệnh bên dưới.

Máy có nhiều bản JDK thì **không cần gỡ** bản khác hay đổi biến môi trường toàn máy: trong mỗi cửa sổ PowerShell chạy dự án, gõ hai dòng sau (đổi đường dẫn thành thư mục JDK 21 của bạn) rồi kiểm lại bằng `java -version`:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

## 1. Giải nén

Bấm phải vào file zip → **Extract All...** → sửa đường dẫn thành `C:\` → **Extract**. File zip chứa sẵn một thư mục `SpaceX`, nên kết quả là `C:\SpaceX`.
Nên dùng đường dẫn **ngắn, không dấu, không khoảng trắng**. Nếu giải nén chỗ khác, vào bên trong cho tới khi thấy file `docker-compose.yml`.
Từ đây gọi thư mục đó là **thư mục gốc** (có các file `docker-compose.yml`, `README.md`, `spacex-database.sql`, `ThongTinDoAn.txt`).

```powershell
cd C:\SpaceX
dir
```

## 2. Tạo file `.env`

File `.env` lưu mật khẩu và cấu hình. Đứng ở thư mục gốc, dán cả khối sau vào PowerShell:

```powershell
@"
MYSQL_ROOT_PASSWORD=spacex_root_2026
MYSQL_DATABASE=spacex
MYSQL_USER=spacex
MYSQL_PASSWORD=spacex_app_2026
DB_URL=jdbc:mysql://127.0.0.1:3306/spacex
DB_USERNAME=spacex
DB_PASSWORD=spacex_app_2026
TRUSTED_PROXY_HOPS=0
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash
"@ | Set-Content -Encoding ascii .env
```

Đây là mật khẩu MySQL của máy chấm, chỉ mở ở `127.0.0.1`, không phải mật khẩu thật.
`DB_USERNAME`, `DB_PASSWORD` phải trùng `MYSQL_USER`, `MYSQL_PASSWORD`. `GEMINI_API_KEY` để trống cũng được (xem mục 8).
Kiểm tra: `dir .env -Force` thấy file. Mọi biến cấu hình, có chú thích, nằm trong `.env.example`.

## 3. Bật MySQL

```powershell
docker compose up -d
docker compose ps
```

Chờ tới khi cột `STATUS` có chữ `(healthy)` (thường 30 giây đến 1 phút; lần đầu lâu hơn vì tải ảnh `mysql:8.4`).
Lặp lại `docker compose ps` để xem. Cổng `3306` phải đang rảnh (xem bảng lỗi).
PowerShell có thể tô **chữ đỏ** các dòng `Creating`, `Started`: đó là thông báo bình thường của Docker, không phải lỗi.

## 4. Nhập file `.sql` (không hỏng tiếng Việt)

> **Không** dùng `Get-Content file.sql | docker ...` trong PowerShell: PowerShell đổi bảng mã nên chữ tiếng Việt thành ký tự lạ. Cách dưới đây chép file vào container rồi để MySQL tự đọc, nên giữ nguyên UTF-8.

```powershell
$id = docker compose ps -q mysql
docker cp .\spacex-database.sql "${id}:/tmp/spacex-database.sql"
docker compose exec -T mysql sh -c 'mysql -uroot -p$MYSQL_ROOT_PASSWORD --default-character-set=utf8mb4 $MYSQL_DATABASE < /tmp/spacex-database.sql'
```

Không có dòng `ERROR` là thành công (có thể thấy một dòng cảnh báo "Using a password on the command line interface can be insecure": bình thường). Bước này mất vài giây.
Nếu thấy `ERROR 2002 (HY000): Can't connect to local MySQL server through socket`: MySQL vẫn đang khởi tạo lần đầu. Chờ khoảng 20 giây rồi chạy lại đúng lệnh nạp (không hại gì khi chạy lại).

**Đã nhập `.sql` thì KHÔNG chạy `scripts\seed-sample-data.ps1`**: file `.sql` đã chứa đủ khóa và bài; script seed chỉ dành cho database trống.

Kiểm tra số khóa và số bài:

```powershell
"SELECT COUNT(*) AS so_khoa FROM courses; SELECT COUNT(*) AS so_bai FROM lessons;" | docker compose exec -T mysql sh -c 'mysql -uroot -p$MYSQL_ROOT_PASSWORD $MYSQL_DATABASE'
```

Mong đợi: `so_khoa` = **10**, `so_bai` = **52**. Tiếng Việt kiểm ở trang web (mục 7): tên khóa phải đọc được, ví dụ "Python cơ bản cho người mới".
Nếu thấy chữ lạ như `Ã`, `á»`: xóa dữ liệu bằng `docker compose down -v` (**chỉ chạy trong thư mục này, lệnh xóa dữ liệu MySQL của dự án**), rồi làm lại từ mục 3.

## 5. Chạy backend (cổng 8080)

```powershell
cd src\backend
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'   # đổi thành thư mục JDK 21 của bạn; bỏ dòng này nếu `java -version` đã là 21
.\mvnw.cmd -version                               # phải thấy "Java version: 21"
.\mvnw.cmd spring-boot:run
```

- Lần đầu Maven tải thư viện nên chờ vài phút (máy tác giả, đã có sẵn bộ nhớ đệm Maven: khoảng 1,5 phút). Các lần sau ngắn hơn.
- Xong khi thấy dòng `Started SpacexApplication in ... seconds`. **Để cửa sổ này mở.**
- Flyway tự kiểm tra 9 migration `V1`–`V9` đã có trong database (đúng, vì `.sql` được xuất từ chính ứng dụng).
- Kiểm tra: mở trình duyệt `http://localhost:8080/api/health` → `{"status":"UP"}`.

## 6. Chạy frontend (cổng 5173)

Mở **cửa sổ PowerShell thứ hai**:

```powershell
cd C:\SpaceX\src\frontend
npm install
npm run dev
```

`npm install` mất khoảng 1 phút (có thể in cảnh báo `deprecated`, bỏ qua). Xong khi thấy `Local:   http://localhost:5173/`. Để cửa sổ này mở.

## 7. Mở web và đăng nhập

Địa chỉ: **http://localhost:5173**

1. Trang chủ phải hiện danh mục và 10 khóa học.
2. Bấm **Đăng nhập**, dùng tài khoản trong `ThongTinDoAn.txt`:
   - Học viên demo: có tiến độ ở khóa Tin học 11, đã mua khóa Python (đọc được bài), có 1 đơn Excel đang chờ thanh toán.
   - Quản trị (Admin): vào `http://localhost:5173/quan-tri` để xem dashboard, khóa, bài, đơn, ghi danh.
3. Học viên: vào **Khóa học của tôi**, mở một bài Tin học 11 để thấy mục lục, câu hỏi tự kiểm tra, nút "Hoàn thành bài".
4. Admin: vào mục đơn hàng; đơn Excel của học viên đang `Chờ thanh toán`; bấm xác nhận (nhập mã giao dịch bất kỳ) thì học viên có quyền học khóa Excel.

**Lưu ý về đơn Excel đang chờ:** đơn tự chuyển `Hết hạn` sau 24 giờ kể từ lúc tạo (thời điểm ghi trong `ThongTinDoAn.txt`). Nếu đã hết hạn, tạo đơn mới như sau:
   1. Đăng nhập **học viên demo** (không phải Admin).
   2. Vào **Khóa học** → khóa **Excel cho công việc văn phòng** (địa chỉ `http://localhost:5173/khoa-hoc/excel-van-phong`).
   3. Bấm **Mua khóa học**. Trang đơn hiện mã QR VietQR, số tiền 299.000 đ và nội dung chuyển khoản: đây là đơn mới, đang `Chờ thanh toán`. Đây là thông tin hư cấu, đừng chuyển tiền thật.
   4. Đăng xuất, đăng nhập **Admin** → **Đơn hàng** → đơn vừa tạo → **Xác nhận đã nhận tiền** → gõ mã giao dịch bất kỳ vào ô "Mã giao dịch trên sao kê" → **Đã nhận đủ tiền**.
   5. Đăng nhập lại học viên: khóa Excel đã nằm ở **Khóa học của tôi**.

   Đơn hết hạn Admin vẫn xác nhận được (tiền về muộn vẫn cấp quyền). Nếu học viên đang có một đơn còn hạn cho cùng khóa thì bấm mua sẽ mở lại đơn đó, không tạo đơn thứ hai.
Đồ án **không thu tiền thật**: tài khoản ngân hàng và mã QR trên trang thanh toán là hư cấu.

## 8. Trợ lý AI (không bắt buộc)

Trợ lý AI cần khóa Gemini. **Thiếu khóa thì chỉ khung chat báo lỗi, mọi phần khác vẫn chạy bình thường.**

1. Vào https://aistudio.google.com/apikey, đăng nhập tài khoản Google, bấm **Create API key**, chép khóa.
2. Mở `.env` (thư mục gốc), điền vào `GEMINI_API_KEY=...` (không dấu cách, không dấu nháy), lưu lại.
3. Trong cửa sổ backend bấm `Ctrl+C`, chạy lại `.\mvnw.cmd spring-boot:run`.
4. Mở một bài học, bấm nút chat ở góc phải dưới, hỏi ví dụ "Cơ sở dữ liệu là gì?". Câu trả lời có nguồn trích dẫn `[1]`, bấm vào nguồn sẽ nhảy tới đúng mục trong bài.

Khóa miễn phí có hạn mức theo phút và theo ngày; gặp lỗi `429` hoặc "quá tải" thì chờ một lúc rồi hỏi lại. Tên model do `GEMINI_MODEL` quyết định; model chính lỗi thì ứng dụng thử `gemini-3.5-flash-lite`.

## 9. Dừng và chạy lại

- Dừng backend, frontend: `Ctrl+C` ở từng cửa sổ.
- Dừng MySQL, **giữ dữ liệu**: `docker compose stop` (ở thư mục gốc). Bật lại: `docker compose up -d`, không cần nhập lại `.sql`.
- Xóa hẳn dữ liệu để làm lại từ đầu: `docker compose down -v`.

## 10. Bảng lỗi hay gặp

| Triệu chứng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `docker : The term 'docker' is not recognized` hoặc `error during connect ... dockerDesktopLinuxEngine` | Chưa cài hoặc chưa bật Docker Desktop | Mở Docker Desktop, chờ "Engine running", chạy lại lệnh |
| `Bind for 127.0.0.1:3306 failed: port is already allocated` | Cổng 3306 đã có MySQL khác (XAMPP, MySQL cài sẵn, container khác) | Tắt MySQL đó (XAMPP Control Panel → Stop), hoặc `docker ps` rồi `docker stop <tên container>` |
| `docker compose ps` mãi không `healthy` | MySQL đang khởi động, hoặc `.env` thiếu `MYSQL_ROOT_PASSWORD` | Chờ 1–2 phút; xem `docker compose logs mysql` |
| `ERROR 1045 (28000): Access denied for user 'root'` khi nhập `.sql` | Volume MySQL cũ được tạo bằng mật khẩu khác | `docker compose down -v`, làm lại từ mục 3 |
| Tên khóa có chữ lạ như `Ã`, `á»` | Nhập `.sql` bằng `Get-Content` hoặc `<` của PowerShell | `docker compose down -v`, làm lại từ mục 3 đúng lệnh `docker cp` ở mục 4 |
| `'url' must start with jdbc` hoặc `Could not resolve placeholder 'DB_URL'` khi chạy backend | Backend không thấy `.env`: sai thư mục hoặc tên file là `.env.txt` | `.env` phải nằm ở thư mục gốc (cùng cấp `docker-compose.yml`); kiểm tra bằng `dir -Force` |
| `invalid target release: 21` hoặc `release version 21 not supported` | Java đang dùng không phải 21 | `java -version`; cài JDK 21, đặt `JAVA_HOME` tới nó, mở PowerShell mới |
| `JAVA_HOME environment variable is not defined correctly` | `JAVA_HOME` sai | Đặt `JAVA_HOME` về thư mục JDK 21 (thư mục chứa `bin\java.exe`), mở PowerShell mới |
| `Communications link failure` hoặc `Connection refused` lúc backend khởi động | MySQL chưa bật hoặc chưa `healthy`; hoặc `DB_URL` sai cổng | `docker compose ps`; đợi `healthy` rồi chạy lại backend |
| `Access denied for user 'spacex'` lúc backend khởi động | `DB_PASSWORD` không trùng `MYSQL_PASSWORD`, hoặc volume cũ | Sửa `.env` cho trùng; nếu volume tạo bằng mật khẩu khác thì `docker compose down -v` rồi nhập lại `.sql` |
| `Port 8080 was already in use` | Ứng dụng khác chiếm cổng 8080 | `Get-NetTCPConnection -LocalPort 8080 -State Listen` để biết PID, tắt ứng dụng đó |
| `Validate failed: Migration checksum mismatch` | Database không phải bản `.sql` kèm theo (đã bị sửa) | `docker compose down -v`, nhập lại `.sql` |
| `npm install` báo `EBADENGINE`, hoặc `npm run dev` lỗi | Node quá cũ | `node -v` phải là 24 (hoặc từ 22.12 trở lên); cài lại Node |
| Trang web trắng, hoặc đăng nhập báo lỗi mạng | Backend chưa chạy xong | Mở `http://localhost:8080/api/health` phải ra `UP`; đợi dòng `Started SpacexApplication` |
| Đăng nhập báo `429` "đăng nhập sai quá nhiều lần" | Gõ sai mật khẩu quá 5 lần trong 15 phút | Chờ 15 phút, hoặc dừng và chạy lại backend (bộ đếm nằm trong bộ nhớ) |
| Khung chat báo lỗi | Chưa có `GEMINI_API_KEY`, hoặc hết hạn mức | Làm mục 8; các phần khác không bị ảnh hưởng |

## Build bản đóng gói (không bắt buộc)

Để chạy thử chỉ cần mục 5 và 6. Mục này tạo **một file JAR chứa cả giao diện và backend**, giống cách `Dockerfile` làm. Làm mục 6 (`npm install`) trước; đứng ở thư mục gốc:

```powershell
cd src\frontend
npm run build                                   # tạo src\frontend\dist

cd ..\backend
New-Item -ItemType Directory -Force src\main\resources\static
Copy-Item ..\frontend\dist\* src\main\resources\static -Recurse
.\mvnw.cmd -DskipTests package                  # tạo target\spacex-0.0.1-SNAPSHOT.jar
```

Chạy thử (MySQL đang bật, backend và frontend ở mục 5, 6 đã tắt; vẫn đứng ở `src\backend` để ứng dụng đọc được `.env`):

```powershell
java -jar target\spacex-0.0.1-SNAPSHOT.jar      # mở http://localhost:8080
```

- Bỏ hai dòng `New-Item`, `Copy-Item` thì JAR chỉ có backend, không có giao diện.
- Bỏ `-DskipTests` thì Maven chạy test trước khi đóng gói (cần Docker, lâu hơn nhiều).
- Làm trong bản clone Git thì xóa các file vừa chép vào `src\main\resources\static` sau khi đóng gói, tránh commit nhầm.
- Đã chạy thật ngày 26/12/2026 với JDK 21 (Temurin 21.0.13) và Node 24.

## Chạy không dùng Docker (chỉ khi không cài được Docker)

Phần này **chưa được thử** trên máy tác giả; ghi lại để tham khảo. Cài MySQL 8.4, rồi trong `mysql` đăng nhập root:

```sql
CREATE DATABASE spacex CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'spacex'@'localhost' IDENTIFIED BY 'spacex_app_2026';
GRANT ALL ON spacex.* TO 'spacex'@'localhost';
```

Nhập file bằng **Command Prompt** (không phải PowerShell): `mysql -uroot -p --default-character-set=utf8mb4 spacex < spacex-database.sql`. Các mục 5–8 giữ nguyên.
