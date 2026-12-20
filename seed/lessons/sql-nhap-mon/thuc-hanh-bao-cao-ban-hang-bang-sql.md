# Thực hành: báo cáo bán hàng

## Dữ liệu

```sql
CREATE TABLE sp (id INTEGER PRIMARY KEY, ten VARCHAR(50), loai VARCHAR(30), gia INTEGER);
CREATE TABLE ban (id INTEGER PRIMARY KEY, sp_id INTEGER, so_luong INTEGER, ngay DATE);

INSERT INTO sp VALUES (1,'Chuột','Phụ kiện',150000), (2,'Bàn phím','Phụ kiện',350000), (3,'Màn hình','Thiết bị',2900000);
INSERT INTO ban VALUES (1,1,5,'2026-03-02'), (2,2,2,'2026-03-05'), (3,1,3,'2026-04-01'), (4,3,1,'2026-04-10');
```

## Câu 1: Doanh thu từng sản phẩm

```sql
SELECT sp.ten, SUM(ban.so_luong) AS da_ban, SUM(ban.so_luong * sp.gia) AS doanh_thu
FROM ban
JOIN sp ON sp.id = ban.sp_id
GROUP BY sp.id, sp.ten
ORDER BY doanh_thu DESC;
```

## Câu 2: Doanh thu theo tháng

```sql
SELECT SUBSTR(ban.ngay, 1, 7) AS thang, SUM(ban.so_luong * sp.gia) AS doanh_thu
FROM ban
JOIN sp ON sp.id = ban.sp_id
GROUP BY SUBSTR(ban.ngay, 1, 7)
ORDER BY thang;
```

`SUBSTR(ngay, 1, 7)` lấy phần năm và tháng, ví dụ `2026-03`.

## Câu 3: Sản phẩm chưa từng bán

```sql
SELECT sp.ten
FROM sp
LEFT JOIN ban ON ban.sp_id = sp.id
WHERE ban.id IS NULL;
```

## Câu 4: Phân nhóm theo doanh thu

```sql
SELECT sp.ten,
       CASE WHEN SUM(ban.so_luong * sp.gia) >= 1000000 THEN 'Chủ lực' ELSE 'Bình thường' END AS nhom
FROM ban
JOIN sp ON sp.id = ban.sp_id
GROUP BY sp.id, sp.ten;
```

## Cách làm một báo cáo

1. Viết câu hỏi bằng lời: cần con số gì, chia theo gì.
2. Xác định bảng và khóa nối.
3. Viết `JOIN` trước, xem dữ liệu thô.
4. Thêm `GROUP BY` và hàm tổng hợp.
5. Kiểm vài dòng bằng tính tay.

## Bài tập

1. Doanh thu theo loại sản phẩm.
2. Sản phẩm bán nhiều nhất trong tháng 4/2026.
3. Thêm một sản phẩm chưa bán và kiểm lại câu 3.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
