# Excel: nhập liệu và định dạng bảng

## Làm quen với bảng tính

Một tệp Excel là một **sổ làm việc** gồm nhiều **trang tính** (sheet). Mỗi trang tính là lưới các **ô**; ô được gọi theo cột và dòng, ví dụ `B3` là ô ở cột B, dòng 3. Nhóm nhiều ô liền nhau gọi là **vùng**, viết `B3:D8`.

## Nhập dữ liệu đúng cách

Quy tắc quan trọng nhất: **mỗi cột một loại thông tin, mỗi dòng một bản ghi**, dòng đầu là tiêu đề.

| Họ tên | Ngày vào làm | Phòng ban | Lương |
|---|---|---|---|
| Nguyễn Lan | 05/03/2024 | Kế toán | 12.000.000 |
| Trần Minh | 12/08/2023 | Kinh doanh | 15.000.000 |

Hãy tránh:

- Dòng trống hoặc cột trống giữa bảng.
- Ô gộp (merge) trong vùng dữ liệu, vì làm hỏng việc sắp xếp, lọc và công thức.
- Trộn đơn vị vào số (ví dụ `12 triệu`). Hãy nhập `12000000` và định dạng hiển thị sau.

Mẹo nhập nhanh: nhấn `Tab` để sang ô bên phải, `Enter` để xuống dòng; nhập hai ô đầu của một dãy rồi kéo **ô điều khiển** ở góc dưới để tự điền tiếp (số thứ tự, ngày, tháng).

## Các kiểu dữ liệu

Excel phân biệt số, ngày giờ và văn bản. Số căn phải, văn bản căn trái. Nếu một số bị căn trái, rất có thể nó đang là văn bản và công thức sẽ không tính được. Chọn kiểu ở nhóm **Number** của thẻ Home (General, Number, Currency, Date, Text...).

Ngày là số trong lòng Excel (ngày thứ mấy kể từ mốc 1/1/1900), nên có thể cộng trừ ngày được.

## Định dạng cho dễ đọc

1. Chọn dòng tiêu đề, tô nền và in đậm.
2. Kẻ khung cho vùng dữ liệu (Home > Borders).
3. Căn chỉnh: chữ căn trái, số căn phải.
4. Đặt định dạng số có dấu phân cách hàng nghìn.
5. Chọn **View > Freeze Panes > Freeze Top Row** để dòng tiêu đề luôn hiện khi cuộn.
6. Nhấp đúp vào đường biên giữa hai tiêu đề cột để tự vừa độ rộng.

## Chuyển vùng dữ liệu thành Table

Chọn một ô trong vùng dữ liệu rồi nhấn `Ctrl + T`. Excel biến nó thành **Table**: tự tô xen kẽ dòng, có sẵn nút lọc, tự mở rộng khi thêm dòng mới và công thức theo cột tự điền xuống. Với dữ liệu dạng danh sách, nên dùng Table.

## Bài tập

1. Lập bảng danh sách 8 nhân viên với 4 cột như trên.
2. Định dạng cột lương theo kiểu có dấu phân cách và cột ngày theo dạng ngày/tháng/năm.
3. Cố định dòng tiêu đề, rồi chuyển bảng thành Table.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
