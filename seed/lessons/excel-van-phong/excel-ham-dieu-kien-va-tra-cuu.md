# Hàm điều kiện và hàm tra cứu

## Bảng ví dụ

| | A | B | C |
|---|---|---|---|
| 1 | Mã | Phòng | Doanh số |
| 2 | NV01 | Bán hàng | 52 |
| 3 | NV02 | Kế toán | 31 |
| 4 | NV03 | Bán hàng | 47 |

## IF: quyết định theo điều kiện

```
=IF(C2>=50, "Đạt", "Chưa đạt")
```

Nhiều mức thì lồng `IF` hoặc dùng `IFS` (Excel 2019 trở lên):

```
=IFS(C2>=50,"Tốt", C2>=40,"Khá", TRUE,"Cần cố gắng")
```

## Đếm và cộng theo điều kiện

| Cần tính | Công thức |
|---|---|
| Số người phòng Bán hàng | `=COUNTIF(B2:B4,"Bán hàng")` |
| Tổng doanh số phòng Bán hàng | `=SUMIF(B2:B4,"Bán hàng",C2:C4)` |
| Nhiều điều kiện | `=SUMIFS(C2:C4,B2:B4,"Bán hàng",C2:C4,">=50")` |

Chú ý thứ tự: `SUMIF` để vùng cần cộng ở **cuối**, `SUMIFS` để ở **đầu**.

## Tra cứu

Tìm doanh số của mã gõ ở ô E2:

```
=VLOOKUP(E2, $A$2:$C$4, 3, FALSE)
```

- `3` là cột thứ ba trong vùng.
- `FALSE` là tìm chính xác; quên nó dễ ra kết quả sai.
- Dấu `$` giữ vùng không trượt khi sao chép công thức.

`XLOOKUP` (Microsoft 365, Excel 2021 trở lên) linh hoạt hơn:

```
=XLOOKUP(E2, A2:A4, C2:C4, "Không có")
```

## Bẫy lỗi

```
=IFERROR(VLOOKUP(E2,$A$2:$C$4,3,FALSE), "Không tìm thấy")
```

Máy dùng định dạng Việt Nam có thể yêu cầu dấu `;` thay cho dấu `,` giữa các tham số.

## Bài tập

1. Thêm cột thưởng: doanh số từ 50 trở lên thưởng 10, còn lại 0.
2. Đếm số người chưa đạt.
3. Làm ô tra cứu phòng ban theo mã nhân viên.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
