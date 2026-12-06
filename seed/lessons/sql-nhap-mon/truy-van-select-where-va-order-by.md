# Truy vấn dữ liệu với SELECT, WHERE và ORDER BY

## Bảng và truy vấn

Cơ sở dữ liệu quan hệ lưu dữ liệu trong **bảng**: mỗi **cột** là một thuộc tính, mỗi **dòng** là một bản ghi. **SQL** là ngôn ngữ để hỏi và thao tác dữ liệu đó. Trong bài này ta dùng một bảng nhỏ tên `hoc_vien`:

| id | ten | thanh_pho | diem |
|---|---|---|---|
| 1 | Lan | Hà Nội | 9.0 |
| 2 | Minh | Đà Nẵng | 7.5 |
| 3 | Hùng | Hà Nội | 6.0 |
| 4 | Mai | Huế | 8.0 |

## SELECT: chọn cột

```sql
SELECT ten, diem
FROM hoc_vien;
```

`SELECT` liệt kê cột cần lấy, `FROM` nói lấy từ bảng nào. Muốn lấy mọi cột dùng dấu `*`:

```sql
SELECT * FROM hoc_vien;
```

Trong công việc thật nên liệt kê tên cột cần dùng thay vì `*`, vì nhanh hơn và rõ ý hơn.

## WHERE: lọc dòng

```sql
SELECT ten, diem
FROM hoc_vien
WHERE diem >= 8;
```

Kết quả chỉ còn Lan và Mai. Các phép so sánh: `=`, `<>` (khác), `<`, `<=`, `>`, `>=`. Ghép điều kiện bằng `AND`, `OR`, `NOT`:

```sql
SELECT ten
FROM hoc_vien
WHERE thanh_pho = 'Hà Nội' AND diem >= 7;
```

Giá trị chữ viết trong **dấu nháy đơn**. Một số mẫu hay dùng:

- `thanh_pho IN ('Hà Nội', 'Huế')`: thuộc một tập giá trị.
- `diem BETWEEN 6 AND 8`: nằm trong khoảng, gồm cả hai đầu.
- `ten LIKE 'M%'`: tên bắt đầu bằng chữ M (`%` thay cho một dãy ký tự bất kỳ).
- `diem IS NULL`: kiểm tra giá trị rỗng. Không dùng `= NULL`.

## ORDER BY: sắp xếp

```sql
SELECT ten, diem
FROM hoc_vien
ORDER BY diem DESC;
```

Mặc định `ORDER BY` xếp **tăng dần** (`ASC`); `DESC` là giảm dần. Có thể xếp theo nhiều cột: `ORDER BY thanh_pho, diem DESC`.

## LIMIT: lấy vài dòng đầu

```sql
SELECT ten, diem
FROM hoc_vien
ORDER BY diem DESC
LIMIT 3;
```

Đây là cách lấy "ba người điểm cao nhất". (Một số hệ quản trị dùng `TOP` hoặc `FETCH FIRST` thay cho `LIMIT`.)

## Thứ tự viết một truy vấn

`SELECT` → `FROM` → `WHERE` → `ORDER BY` → `LIMIT`. Câu lệnh kết thúc bằng dấu chấm phẩy.

## Bài tập

1. Lấy tên và thành phố của những học viên có điểm dưới 8.
2. Lấy tên các học viên ở Hà Nội, xếp theo điểm giảm dần.
3. Lấy hai học viên có điểm thấp nhất.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
