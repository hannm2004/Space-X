# Dự án nhỏ: sổ chi tiêu

## Yêu cầu

Chương trình cho phép:

1. Thêm một khoản chi (nội dung, số tiền, loại).
2. Xem các khoản đã chi.
3. Xem tổng chi theo loại.
4. Lưu lại để lần sau mở vẫn còn.

## Chọn cấu trúc dữ liệu

Mỗi khoản chi là một từ điển, cả sổ là một danh sách:

```python
so_chi = [
    {"noi_dung": "Cơm trưa", "so_tien": 35000, "loai": "Ăn uống"},
    {"noi_dung": "Vé xe buýt", "so_tien": 7000, "loai": "Đi lại"},
]
```

## Lưu và đọc bằng JSON

```python
import json

TEP = "so_chi.json"

def doc_so():
    try:
        with open(TEP, encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return []

def luu_so(so_chi):
    with open(TEP, "w", encoding="utf-8") as f:
        json.dump(so_chi, f, ensure_ascii=False, indent=2)
```

## Thêm khoản chi và tính tổng

```python
def them_khoan(so_chi, noi_dung, so_tien, loai):
    if so_tien <= 0:
        raise ValueError("Số tiền phải lớn hơn 0")
    so_chi.append({"noi_dung": noi_dung, "so_tien": so_tien, "loai": loai})

def tong_theo_loai(so_chi):
    tong = {}
    for khoan in so_chi:
        tong[khoan["loai"]] = tong.get(khoan["loai"], 0) + khoan["so_tien"]
    return tong
```

Hai hàm này không gọi `input` hay `print`, nên dễ kiểm tra:

```python
thu = []
them_khoan(thu, "Cơm", 30000, "Ăn uống")
them_khoan(thu, "Nước", 10000, "Ăn uống")
assert tong_theo_loai(thu) == {"Ăn uống": 40000}
```

## Vòng lặp chính

```python
def chay():
    so_chi = doc_so()
    while True:
        chon = input("1. Thêm  2. Xem  3. Tổng theo loại  0. Thoát: ")
        if chon == "1":
            noi_dung = input("Nội dung: ")
            loai = input("Loại: ")
            try:
                them_khoan(so_chi, noi_dung, int(input("Số tiền: ")), loai)
                luu_so(so_chi)
            except ValueError:
                print("Số tiền không hợp lệ.")
        elif chon == "2":
            for i, k in enumerate(so_chi, start=1):
                print(i, k["noi_dung"], k["so_tien"], k["loai"])
        elif chon == "3":
            for loai, tong in tong_theo_loai(so_chi).items():
                print(loai, tong)
        elif chon == "0":
            break
```

Thêm dòng `chay()` ở cuối tệp để khởi động.

## Bài tập mở rộng

1. Thêm chức năng xóa một khoản theo số thứ tự.
2. Lưu ngày chi và xem tổng theo tháng.
3. Xuất sổ ra tệp CSV để mở bằng Excel.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
