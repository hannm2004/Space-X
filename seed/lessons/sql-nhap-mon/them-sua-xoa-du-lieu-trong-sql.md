# Thêm, sửa và xóa dữ liệu

## Bảng dùng trong bài

```sql
CREATE TABLE san_pham (
    id INTEGER PRIMARY KEY,
    ten VARCHAR(100) NOT NULL,
    gia INTEGER NOT NULL,
    ton_kho INTEGER NOT NULL DEFAULT 0
);
```

## Thêm dòng: INSERT

```sql
INSERT INTO san_pham (id, ten, gia, ton_kho) VALUES (1, 'Chuột', 150000, 20);

INSERT INTO san_pham (id, ten, gia) VALUES
    (2, 'Bàn phím', 350000),
    (3, 'Tai nghe', 420000);
```

Nên **ghi tên cột** để câu lệnh vẫn đúng khi bảng thêm cột mới. Cột không ghi sẽ nhận giá trị mặc định.

## Sửa dữ liệu: UPDATE

```sql
UPDATE san_pham
SET gia = 160000, ton_kho = ton_kho - 1
WHERE id = 1;
```

## Xóa dữ liệu: DELETE

```sql
DELETE FROM san_pham WHERE id = 3;
```

**Cảnh báo:** `UPDATE` và `DELETE` không có `WHERE` sẽ áp dụng cho **mọi dòng**. Thói quen an toàn: viết `SELECT` với cùng điều kiện trước, xem đúng các dòng cần sửa rồi mới đổi thành `UPDATE` hay `DELETE`.

## Giao dịch

Giao dịch gom nhiều lệnh thành một việc: hoặc tất cả cùng thành công, hoặc không lệnh nào có hiệu lực.

```sql
BEGIN;
UPDATE san_pham SET ton_kho = ton_kho - 2 WHERE id = 1;
UPDATE san_pham SET ton_kho = ton_kho + 2 WHERE id = 2;
COMMIT;
```

Thấy sai trước khi `COMMIT` thì gõ `ROLLBACK` để quay lại.

## Bài tập

1. Thêm ba sản phẩm mới bằng một câu lệnh.
2. Tăng giá 10% cho sản phẩm dưới 200000.
3. Xóa các sản phẩm tồn kho bằng 0, nhớ `SELECT` kiểm tra trước.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
