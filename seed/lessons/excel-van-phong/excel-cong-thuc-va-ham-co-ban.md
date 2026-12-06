# Excel: công thức và các hàm cơ bản

## Công thức

Mọi công thức trong Excel bắt đầu bằng dấu `=`. Bạn có thể tính trực tiếp, hoặc tốt hơn là **tham chiếu tới ô** để kết quả tự cập nhật khi dữ liệu đổi:

```text
=B2*C2
```

Các phép tính: `+`, `-`, `*`, `/`, `^` (lũy thừa). Excel tính nhân chia trước, cộng trừ sau; dùng ngoặc để đổi thứ tự.

## Các hàm thường dùng

| Hàm | Công dụng | Ví dụ |
|---|---|---|
| `SUM` | Tổng | `=SUM(D2:D10)` |
| `AVERAGE` | Trung bình | `=AVERAGE(D2:D10)` |
| `MIN`, `MAX` | Nhỏ nhất, lớn nhất | `=MAX(D2:D10)` |
| `COUNT` | Đếm ô có số | `=COUNT(D2:D10)` |
| `COUNTA` | Đếm ô không trống | `=COUNTA(A2:A10)` |
| `ROUND` | Làm tròn | `=ROUND(D2*0.1, 0)` |

## Hàm điều kiện IF

`IF` trả về giá trị này hay giá trị khác tùy một điều kiện:

```text
=IF(D2>=8, "Đạt", "Chưa đạt")
```

Đọc là: nếu D2 từ 8 trở lên thì "Đạt", ngược lại "Chưa đạt". Có thể lồng nhiều `IF`, hoặc kết hợp bằng `AND`, `OR`:

```text
=IF(AND(D2>=5, E2>=5), "Qua môn", "Học lại")
```

## Tính theo điều kiện: SUMIF và COUNTIF

```text
=SUMIF(C2:C20, "Kế toán", D2:D20)
=COUNTIF(C2:C20, "Kế toán")
```

Câu đầu cộng cột lương (D) của những dòng có phòng ban (C) là "Kế toán". Câu sau đếm số người thuộc phòng đó. Hai hàm này thay được rất nhiều phép tính tay.

## Địa chỉ tương đối và tuyệt đối

Khi sao chép công thức xuống dòng dưới, địa chỉ ô **tự dịch theo**: `=B2*C2` thành `=B3*C3`. Đó là địa chỉ **tương đối**. Muốn cố định một ô (ví dụ tỷ lệ thuế đặt ở `F1`), dùng địa chỉ **tuyệt đối** với dấu `$`:

```text
=D2*$F$1
```

Nhấn `F4` khi đang nhập địa chỉ để thêm dấu `$` nhanh.

## Các thông báo lỗi hay gặp

| Lỗi | Thường do |
|---|---|
| `#DIV/0!` | Chia cho 0 hoặc ô trống |
| `#VALUE!` | Tính với văn bản ở nơi cần số |
| `#NAME?` | Gõ sai tên hàm |
| `#REF!` | Ô được tham chiếu đã bị xóa |

Khi gặp lỗi, nhấp vào ô và đọc lại công thức ở thanh công thức; thường chỉ là sai một địa chỉ.

## Bài tập

1. Với bảng lương, tính tổng, trung bình, cao nhất và thấp nhất của cột lương.
2. Thêm cột "Thưởng" bằng 10% lương, tỷ lệ 10% đặt ở một ô riêng và dùng địa chỉ tuyệt đối.
3. Dùng `SUMIF` tính tổng lương của từng phòng ban.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
