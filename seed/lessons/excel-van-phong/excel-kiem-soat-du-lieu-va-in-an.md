# Kiểm soát dữ liệu nhập và in ấn

## Chặn nhập sai: Data Validation

Chọn vùng cần nhập rồi vào **Data > Data Validation**.

| Muốn | Chọn ở ô Allow |
|---|---|
| Chỉ chọn từ danh sách | List, gõ `Bán hàng,Kế toán,Kho` |
| Số nguyên từ 0 đến 100 | Whole number |
| Ngày trong năm nay | Date |

Tab **Error Alert** cho phép viết thông báo dễ hiểu khi nhập sai. Lưu ý: dán dữ liệu từ nơi khác có thể ghi đè quy tắc.

## Tìm dòng trùng

- Tô màu: **Home > Conditional Formatting > Highlight Cells Rules > Duplicate Values**.
- Xóa: **Data > Remove Duplicates** (nên sao lưu trước).

## Cố định tiêu đề

Bảng dài cuộn xuống sẽ mất dòng tiêu đề. Chọn **View > Freeze Panes > Freeze Top Row**.

## Bảo vệ trang tính

Mở khóa các ô được phép nhập (**Format Cells > Protection**, bỏ chọn Locked), sau đó **Review > Protect Sheet**. Đây là để tránh sửa nhầm, không phải biện pháp bảo mật mạnh.

## In bảng cho đẹp

1. **Page Layout > Orientation**: chọn ngang nếu bảng rộng.
2. **Page Layout > Print Titles**: lặp dòng tiêu đề ở mọi trang.
3. Trong hộp thoại in, chọn **Fit All Columns on One Page**.
4. Xem **Print Preview** trước khi in.

## Bài tập

1. Tạo cột "Phòng ban" chỉ chọn được từ danh sách.
2. Chặn điểm ngoài khoảng 0 đến 10 kèm thông báo tiếng Việt.
3. In bảng 100 dòng sao cho trang nào cũng có tiêu đề.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
