# Thiết kế bảng: khóa chính, khóa ngoại và ràng buộc

## Vì sao phải tách bảng?

Nếu ghi tên và số điện thoại khách vào từng đơn hàng, khách đổi số là phải sửa hàng trăm dòng. Tách thành bảng `khach` và bảng `don_hang`, đơn chỉ lưu **mã khách**.

## Khóa chính

**Khóa chính** nhận diện duy nhất một dòng: không trùng, không được để trống.

```sql
CREATE TABLE khach (
    id INTEGER PRIMARY KEY,
    ten VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE
);
```

## Khóa ngoại

**Khóa ngoại** trỏ tới khóa chính của bảng khác, để không có đơn hàng của một khách không tồn tại.

```sql
CREATE TABLE don_hang (
    id INTEGER PRIMARY KEY,
    khach_id INTEGER NOT NULL,
    ngay_dat DATE NOT NULL,
    tong_tien INTEGER NOT NULL CHECK (tong_tien >= 0),
    FOREIGN KEY (khach_id) REFERENCES khach(id)
);
```

## Các ràng buộc thường dùng

| Ràng buộc | Ý nghĩa |
|---|---|
| `NOT NULL` | bắt buộc có giá trị |
| `UNIQUE` | không trùng giữa các dòng |
| `CHECK` | giá trị phải thỏa điều kiện |
| `DEFAULT` | giá trị khi không ghi |
| `FOREIGN KEY` | phải trỏ tới dòng có thật |

## Quan hệ nhiều – nhiều

Một đơn có nhiều sản phẩm, một sản phẩm nằm trong nhiều đơn. Cần **bảng nối**:

```sql
CREATE TABLE chi_tiet_don (
    don_id INTEGER NOT NULL,
    san_pham_id INTEGER NOT NULL,
    so_luong INTEGER NOT NULL CHECK (so_luong > 0),
    don_gia INTEGER NOT NULL,
    PRIMARY KEY (don_id, san_pham_id)
);
```

`don_gia` được chép vào đây để đơn cũ không đổi khi giá sản phẩm thay đổi.

## Chọn kiểu dữ liệu

- Tiền Việt Nam: số nguyên, không dùng `FLOAT` vì có sai số.
- Ngày: `DATE`, ngày giờ: `DATETIME`, đừng lưu ngày dạng chuỗi.
- Số điện thoại: chuỗi, vì có số 0 ở đầu.

## Bài tập

1. Thiết kế bảng `lop` và `hoc_vien`, mỗi học viên thuộc một lớp.
2. Thêm ràng buộc điểm từ 0 đến 10.
3. Cho học viên học nhiều lớp thì cần thêm bảng nào?

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
