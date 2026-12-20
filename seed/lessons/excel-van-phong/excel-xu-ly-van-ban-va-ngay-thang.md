# Xử lý văn bản và ngày tháng

## Làm sạch văn bản

| Hàm | Tác dụng | Ví dụ với A2 = `"  nguyễn   VĂN an "` |
|---|---|---|
| `TRIM` | bỏ dấu cách thừa | `nguyễn VĂN an` |
| `PROPER` | viết hoa đầu từ | dùng cùng `TRIM` ra `Nguyễn Văn An` |
| `UPPER` | viết hoa hết | chữ in |
| `LEN` | đếm ký tự | độ dài chuỗi |

```
=PROPER(TRIM(A2))
```

## Tách và ghép

```
=LEFT(A2, 2)          lấy 2 ký tự đầu
=RIGHT(A2, 4)         lấy 4 ký tự cuối
=MID(A2, 3, 5)        lấy 5 ký tự từ vị trí thứ 3
=B2 & " " & C2        ghép họ và tên
=TEXTJOIN(", ", TRUE, A2:A10)
```

`TEXTJOIN` có từ Excel 2019. Cần tách nhanh cả cột thì dùng **Data > Text to Columns**, hoặc gõ mẫu một ô rồi nhấn `Ctrl + E` (Flash Fill).

## Ngày tháng

Excel lưu ngày là **số**, nên cộng trừ được:

```
=B2 - A2              số ngày giữa hai mốc
=A2 + 7               một tuần sau
=TODAY()              hôm nay
=EDATE(A2, 1)         một tháng sau
=EOMONTH(A2, 0)       ngày cuối tháng
```

Tính tuổi tròn:

```
=DATEDIF(A2, TODAY(), "y")
```

Số ngày làm việc (bỏ thứ Bảy, Chủ nhật):

```
=NETWORKDAYS(A2, B2)
```

Hiển thị ngày theo ý muốn:

```
=TEXT(A2, "dd/mm/yyyy")
```

Nếu ngày nằm lệch trái trong ô thì Excel đang coi nó là chữ, hãy nhập lại theo định dạng của máy.

## Bài tập

1. Chuẩn hóa cột họ tên bị viết lộn xộn.
2. Tính số ngày còn lại tới hạn nộp báo cáo.
3. Lấy mã phòng là 3 ký tự đầu của mã nhân viên.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
