# Hàm tổng hợp và GROUP BY

Truy vấn ở bài trước trả về từng dòng. Khi cần **con số tóm tắt** (có bao nhiêu, trung bình bao nhiêu, cao nhất là ai...) ta dùng hàm tổng hợp. Bài này dùng bảng `don_hang`:

| id | khach | khu_vuc | so_tien |
|---|---|---|---|
| 1 | Lan | Bắc | 200000 |
| 2 | Minh | Trung | 150000 |
| 3 | Lan | Bắc | 300000 |
| 4 | Hùng | Nam | 100000 |
| 5 | Mai | Trung | 250000 |

## Các hàm tổng hợp

| Hàm | Ý nghĩa |
|---|---|
| `COUNT(*)` | Đếm số dòng |
| `SUM(cot)` | Tổng |
| `AVG(cot)` | Trung bình |
| `MIN(cot)`, `MAX(cot)` | Nhỏ nhất, lớn nhất |

```sql
SELECT COUNT(*) AS so_don, SUM(so_tien) AS tong_tien, AVG(so_tien) AS trung_binh
FROM don_hang;
```

Kết quả: 5 đơn, tổng 1.000.000, trung bình 200.000. `AS` đặt tên gọn cho cột kết quả. `COUNT(cot)` chỉ đếm dòng có giá trị khác rỗng ở cột đó, còn `COUNT(*)` đếm mọi dòng.

## GROUP BY: nhóm rồi tổng hợp

Muốn biết tổng tiền **của từng khu vực**:

```sql
SELECT khu_vuc, COUNT(*) AS so_don, SUM(so_tien) AS tong_tien
FROM don_hang
GROUP BY khu_vuc;
```

| khu_vuc | so_don | tong_tien |
|---|---|---|
| Bắc | 2 | 500000 |
| Trung | 2 | 400000 |
| Nam | 1 | 100000 |

Quy tắc: mọi cột trong `SELECT` mà **không** nằm trong hàm tổng hợp thì phải xuất hiện trong `GROUP BY`.

## WHERE và HAVING

- `WHERE` lọc **dòng** trước khi nhóm.
- `HAVING` lọc **nhóm** sau khi đã tổng hợp.

```sql
SELECT khu_vuc, SUM(so_tien) AS tong_tien
FROM don_hang
WHERE so_tien >= 150000
GROUP BY khu_vuc
HAVING SUM(so_tien) >= 400000
ORDER BY tong_tien DESC;
```

Câu này bỏ các đơn dưới 150.000, nhóm theo khu vực, chỉ giữ khu vực có tổng từ 400.000 trở lên, rồi xếp giảm dần.

## Thứ tự thực hiện

Về logic: `FROM` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY`. Hiểu thứ tự này giúp bạn biết vì sao không dùng được tên cột gán bằng `AS` ở trong `WHERE`.

## Lưu ý với giá trị rỗng

Hàm tổng hợp bỏ qua `NULL` (trừ `COUNT(*)`). Nếu cột có nhiều `NULL`, trung bình tính trên các dòng có giá trị chứ không chia cho tổng số dòng.

## Bài tập

1. Đếm số khách khác nhau đã đặt hàng (gợi ý: `COUNT(DISTINCT khach)`).
2. Tính tổng tiền của từng khách, xếp giảm dần.
3. Liệt kê các khu vực có từ 2 đơn trở lên.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
