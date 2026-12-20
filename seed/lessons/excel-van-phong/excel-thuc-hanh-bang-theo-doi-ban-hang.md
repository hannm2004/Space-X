# Thực hành: bảng theo dõi bán hàng

## Kết quả cần có

Một tệp gồm ba trang tính:

| Trang | Nội dung |
|---|---|
| `DanhMuc` | mã hàng, tên hàng, đơn giá |
| `BanHang` | ngày, mã hàng, số lượng, tên, đơn giá, thành tiền |
| `TongHop` | doanh thu theo hàng và biểu đồ |

## Bước 1: Danh mục

Nhập vài mặt hàng vào `DanhMuc`, chọn vùng rồi nhấn `Ctrl + T` để biến thành **Table**. Đặt tên bảng là `DM` ở tab Table Design.

## Bước 2: Trang bán hàng

Người dùng chỉ nhập ngày, mã hàng, số lượng. Cột mã hàng dùng Data Validation kiểu List trỏ tới cột mã trong danh mục.

Tên hàng (ô D2), đơn giá (E2), thành tiền (F2):

```
=IFERROR(VLOOKUP(B2, DM, 2, FALSE), "")
=IFERROR(VLOOKUP(B2, DM, 3, FALSE), 0)
=C2 * E2
```

Công thức tra cứu lấy giá **hiện tại**. Nếu cần giữ giá lúc bán, dán giá thành giá trị (**Paste Special > Values**).

## Bước 3: Tổng hợp

Dùng `SUMIF` cho từng mặt hàng (mã ở ô A2 của `TongHop`):

```
=SUMIF(BanHang!B:B, A2, BanHang!F:F)
```

Hoặc dùng **Insert > PivotTable** từ trang `BanHang`, kéo tên hàng vào Rows và thành tiền vào Values.

## Bước 4: Biểu đồ

Chọn hai cột tên hàng và doanh thu, vào **Insert > Column Chart**. Đặt tiêu đề rõ, ghi đơn vị (đồng).

## Kiểm tra lại

- Tổng ở `TongHop` phải bằng `=SUM(BanHang!F:F)`.
- Nhập một mã sai: ô tên phải trống, không hiện `#N/A`.
- Thêm một dòng mới: công thức và tổng hợp có cập nhật không.

## Bài tập

1. Thêm cột nhân viên bán và tổng hợp theo nhân viên.
2. Tô màu các đơn từ 1.000.000 đồng trở lên.
3. Cố định dòng tiêu đề và thiết lập in trên một trang ngang.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
