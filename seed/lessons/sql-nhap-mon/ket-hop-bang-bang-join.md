# Kết hợp bảng bằng JOIN

Dữ liệu thật hiếm khi nằm trong một bảng. Thay vì ghi lại tên khách ở mọi đơn hàng, ta tách thành hai bảng và nối bằng **khóa**.

`khach_hang`:

| id | ten | thanh_pho |
|---|---|---|
| 1 | Lan | Hà Nội |
| 2 | Minh | Đà Nẵng |
| 3 | Mai | Huế |

`don_hang`:

| id | khach_id | so_tien |
|---|---|---|
| 10 | 1 | 200000 |
| 11 | 1 | 300000 |
| 12 | 2 | 150000 |

Cột `khach_id` của `don_hang` tham chiếu tới `id` của `khach_hang`: đó là **khóa ngoại**. Lan có hai đơn, Minh một đơn, Mai chưa có đơn nào.

## INNER JOIN

Chỉ giữ những dòng khớp ở **cả hai** bảng:

```sql
SELECT k.ten, d.so_tien
FROM khach_hang AS k
INNER JOIN don_hang AS d ON d.khach_id = k.id;
```

| ten | so_tien |
|---|---|
| Lan | 200000 |
| Lan | 300000 |
| Minh | 150000 |

Mai không xuất hiện vì không có đơn. Mệnh đề `ON` nói hai bảng khớp nhau ở đâu. Ta đặt **bí danh** `k`, `d` cho gọn và để chỉ rõ cột thuộc bảng nào.

## LEFT JOIN

Giữ **mọi dòng của bảng bên trái**, kể cả khi không có dòng khớp bên phải (phần thiếu là `NULL`):

```sql
SELECT k.ten, d.so_tien
FROM khach_hang AS k
LEFT JOIN don_hang AS d ON d.khach_id = k.id;
```

Lần này Mai có mặt với `so_tien` là `NULL`. Dùng `LEFT JOIN` khi muốn thấy cả những khách chưa mua gì.

Muốn chỉ liệt kê khách **chưa có đơn**:

```sql
SELECT k.ten
FROM khach_hang AS k
LEFT JOIN don_hang AS d ON d.khach_id = k.id
WHERE d.id IS NULL;
```

## JOIN kết hợp GROUP BY

Tổng tiền theo khách, kể cả khách chưa mua:

```sql
SELECT k.ten, COALESCE(SUM(d.so_tien), 0) AS tong_tien
FROM khach_hang AS k
LEFT JOIN don_hang AS d ON d.khach_id = k.id
GROUP BY k.id, k.ten;
```

`COALESCE(x, 0)` thay `NULL` bằng 0 để kết quả dễ đọc.

## Lỗi hay gặp

- **Quên điều kiện `ON`:** kết quả nhân chéo, mỗi dòng của bảng này ghép với mọi dòng của bảng kia, số dòng bùng nổ.
- **Cột không rõ ràng:** hai bảng cùng có cột `id` thì phải ghi `k.id`, `d.id`.
- **Dùng `WHERE` lọc bảng bên phải của `LEFT JOIN`:** làm mất các dòng `NULL` và biến nó thành `INNER JOIN`. Hãy đặt điều kiện vào `ON` khi cần giữ dòng.

## Bài tập

1. Liệt kê tên khách và số đơn của mỗi người (kể cả người có 0 đơn).
2. Lấy tên khách ở Hà Nội cùng tổng tiền các đơn của họ.
3. Giải thích bằng lời vì sao `INNER JOIN` không cho thấy Mai.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
