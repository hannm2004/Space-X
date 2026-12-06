# Danh sách và từ điển trong Python

Một biến thường chỉ chứa một giá trị. Khi cần giữ nhiều giá trị cùng lúc, Python có hai cấu trúc rất hay dùng: **danh sách** (`list`) và **từ điển** (`dict`).

## Danh sách

Danh sách là dãy giá trị có thứ tự, viết trong ngoặc vuông:

```python
diem = [8.5, 7, 9, 6.5]
print(diem[0])      # 8.5, phần tử đầu tiên
print(diem[-1])     # 6.5, phần tử cuối cùng
print(len(diem))    # 4, số phần tử
```

**Chỉ số bắt đầu từ 0.** Chỉ số âm đếm từ cuối về.

Các thao tác thường dùng:

```python
diem.append(10)        # thêm vào cuối
diem.remove(7)         # xóa giá trị 7 đầu tiên tìm thấy
diem.sort()            # sắp xếp tăng dần
print(sum(diem) / len(diem))   # điểm trung bình
```

### Duyệt danh sách

```python
for d in diem:
    if d >= 8:
        print(d, "là điểm giỏi")
```

Vòng `for` lấy lần lượt từng phần tử gán cho `d`. Không cần tự quản lý chỉ số.

## Từ điển

Từ điển lưu **cặp khóa và giá trị**, viết trong ngoặc nhọn. Dùng khi muốn tra theo tên thay vì theo vị trí:

```python
hoc_vien = {"ten": "Lan", "tuoi": 20, "khoa": "Python"}
print(hoc_vien["ten"])        # Lan
hoc_vien["tuoi"] = 21         # sửa giá trị
hoc_vien["email"] = "lan@example.com"   # thêm cặp mới
```

Tra khóa không có sẽ báo lỗi `KeyError`. Dùng `get` để có giá trị mặc định:

```python
print(hoc_vien.get("sdt", "chưa có"))
```

### Duyệt từ điển

```python
for khoa, gia_tri in hoc_vien.items():
    print(khoa, "=", gia_tri)
```

## Kết hợp: danh sách các từ điển

Cách mô tả nhiều đối tượng cùng loại rất hay gặp:

```python
lop = [
    {"ten": "Lan", "diem": 9},
    {"ten": "Minh", "diem": 7.5},
]
for hv in lop:
    print(hv["ten"], hv["diem"])
```

## Khi nào dùng cái nào?

| Cần | Dùng |
|---|---|
| Dãy giá trị cùng loại, quan trọng thứ tự | `list` |
| Tra giá trị theo tên (khóa) | `dict` |

## Bài tập

1. Cho `so = [4, 9, 2, 7]`. In số lớn nhất, nhỏ nhất và tổng (gợi ý: `max`, `min`, `sum`).
2. Tạo từ điển lưu tên, tuổi và thành phố của bạn rồi in từng cặp.
3. Tạo danh sách 3 học viên (mỗi người là một từ điển có `ten` và `diem`) và in tên những người có điểm từ 8 trở lên.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
