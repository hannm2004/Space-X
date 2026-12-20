# Truy vấn lồng và biểu thức CASE

## Bảng ví dụ

| id | ten | lop | diem |
|---|---|---|---|
| 1 | Lan | A | 9.0 |
| 2 | Minh | A | 7.5 |
| 3 | Hùng | B | 6.0 |
| 4 | Mai | B | 8.0 |

```sql
CREATE TABLE hv (id INTEGER PRIMARY KEY, ten VARCHAR(50), lop VARCHAR(10), diem DECIMAL(4,1));
INSERT INTO hv VALUES (1,'Lan','A',9.0), (2,'Minh','A',7.5), (3,'Hùng','B',6.0), (4,'Mai','B',8.0);
```

## Truy vấn lồng

Ai có điểm cao hơn điểm trung bình?

```sql
SELECT ten, diem
FROM hv
WHERE diem > (SELECT AVG(diem) FROM hv);
```

Câu trong ngoặc tính trung bình (7.625), câu ngoài lọc ra Lan và Mai.

## Lồng với IN

```sql
SELECT ten
FROM hv
WHERE lop IN (SELECT lop FROM hv WHERE diem >= 9);
```

Kết quả là mọi học viên trong những lớp có ít nhất một điểm 9 trở lên.

## CASE: phân loại

```sql
SELECT ten,
       CASE
           WHEN diem >= 8 THEN 'Giỏi'
           WHEN diem >= 6.5 THEN 'Khá'
           ELSE 'Cần cố gắng'
       END AS xep_loai
FROM hv;
```

Điều kiện được xét từ trên xuống, gặp điều kiện đúng đầu tiên thì dừng.

## Đếm có điều kiện

```sql
SELECT lop,
       COUNT(*) AS si_so,
       SUM(CASE WHEN diem >= 8 THEN 1 ELSE 0 END) AS so_gioi
FROM hv
GROUP BY lop
ORDER BY lop;
```

## Đặt tên cho bước trung gian: WITH

```sql
WITH tb_lop AS (
    SELECT lop, AVG(diem) AS tb FROM hv GROUP BY lop
)
SELECT hv.ten, hv.diem, tb_lop.tb
FROM hv
JOIN tb_lop ON tb_lop.lop = hv.lop
WHERE hv.diem > tb_lop.tb;
```

`WITH` giúp câu dài dễ đọc hơn (MySQL hỗ trợ từ bản 8.0).

## Bài tập

1. Tìm người có điểm cao nhất bằng truy vấn lồng.
2. Đếm số người "Khá" của mỗi lớp.
3. Liệt kê lớp có điểm trung bình cao hơn trung bình toàn trường.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
