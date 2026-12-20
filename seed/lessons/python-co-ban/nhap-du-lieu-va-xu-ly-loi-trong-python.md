# Nhập dữ liệu, ép kiểu và xử lý lỗi

## Nhận dữ liệu từ bàn phím

Hàm `input()` in ra lời nhắc rồi chờ người dùng gõ. Kết quả **luôn là chuỗi**, kể cả khi người dùng gõ số:

```python
ten = input("Bạn tên gì? ")
print("Xin chào,", ten)
```

## Ép kiểu

Muốn tính toán phải đổi chuỗi sang số:

| Hàm | Đổi thành | Ví dụ |
|---|---|---|
| `int()` | số nguyên | `int("12")` ra `12` |
| `float()` | số thực | `float("7.5")` ra `7.5` |
| `str()` | chuỗi | `str(12)` ra `"12"` |

```python
a = "3"
b = "4"
print(a + b)             # 34  (nối chuỗi)
print(int(a) + int(b))   # 7   (cộng số)
```

## Khi dữ liệu sai

`int("mười")` làm chương trình dừng với lỗi `ValueError`. Dùng `try` / `except` để xử lý:

```python
def doc_so_nguyen(chuoi):
    try:
        return int(chuoi)
    except ValueError:
        return None

print(doc_so_nguyen("25"))     # 25
print(doc_so_nguyen("abc"))    # None
```

- Lệnh có thể lỗi đặt trong `try`.
- `except` ghi rõ **loại lỗi** muốn bắt. Đừng viết `except:` trống, vì nó nuốt cả những lỗi bạn không lường trước.

## Hỏi lại đến khi đúng

```python
def hoi_tuoi():
    while True:
        cau_tra_loi = input("Tuổi của bạn: ")
        try:
            tuoi = int(cau_tra_loi)
        except ValueError:
            print("Hãy gõ một số nguyên.")
            continue
        if 0 < tuoi < 120:
            return tuoi
        print("Tuổi không hợp lý.")
```

## Bài tập

1. Viết chương trình nhập chiều dài và chiều rộng rồi in diện tích hình chữ nhật.
2. Sửa chương trình để gõ chữ thì được hỏi lại.
3. Viết hàm `chia(a, b)` trả về `None` khi `b` bằng 0 (bắt `ZeroDivisionError`).

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
