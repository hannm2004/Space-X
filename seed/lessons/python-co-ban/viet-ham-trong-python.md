# Viết hàm trong Python

## Vì sao cần hàm?

Khi cùng một đoạn mã xuất hiện nhiều lần, ta gom nó vào một **hàm** và đặt tên. Mỗi lần cần, chỉ việc gọi tên. Mã ngắn hơn, dễ đọc hơn và sửa một chỗ là đúng ở mọi nơi.

## Định nghĩa và gọi hàm

```python
def chao(ten):
    print("Xin chào,", ten)

chao("Lan")
chao("Minh")
```

- `def` bắt đầu định nghĩa, theo sau là tên hàm và ngoặc chứa **tham số**.
- Thân hàm phải **thụt lề**.
- Định nghĩa xong, hàm chưa chạy cho đến khi bạn **gọi** nó.

## Giá trị trả về

Hàm có thể trả kết quả bằng `return`:

```python
def dien_tich(dai, rong):
    return dai * rong

s = dien_tich(5, 3)
print(s)      # 15
```

Khác nhau giữa `print` và `return`: `print` chỉ in ra màn hình, còn `return` đưa giá trị về cho nơi gọi để dùng tiếp (gán vào biến, tính tiếp...). Hàm không có `return` sẽ trả về `None`.

## Tham số mặc định

```python
def tinh_gia(gia, thue=0.1):
    return gia * (1 + thue)

print(tinh_gia(100))        # 110.0
print(tinh_gia(100, 0.08))  # 108.0
```

Nếu người gọi không truyền `thue`, hàm dùng giá trị mặc định 0.1.

## Biến trong hàm

Biến tạo trong hàm chỉ tồn tại **trong hàm đó** (biến cục bộ). Hàm khác hoặc bên ngoài không nhìn thấy nó:

```python
def dem():
    so_lan = 3
    return so_lan

dem()
print(so_lan)   # NameError
```

Cách tốt là truyền dữ liệu vào bằng tham số và lấy kết quả ra bằng `return`, thay vì dùng chung biến bên ngoài.

## Ví dụ tổng hợp: xếp loại

```python
def xep_loai(diem):
    if diem >= 8:
        return "Giỏi"
    elif diem >= 6.5:
        return "Khá"
    return "Cần cố gắng"

for d in [9, 7, 5]:
    print(d, xep_loai(d))
```

Hàm làm đúng **một việc** và có tên mô tả việc đó, nên đọc lại rất dễ hiểu.

## Bài tập

1. Viết hàm `la_so_chan(n)` trả về `True` nếu `n` chẵn.
2. Viết hàm `trung_binh(ds)` nhận danh sách số và trả về trung bình cộng.
3. Dùng hai hàm trên để in các số chẵn trong danh sách `[3, 8, 12, 5]` và trung bình của chúng.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
