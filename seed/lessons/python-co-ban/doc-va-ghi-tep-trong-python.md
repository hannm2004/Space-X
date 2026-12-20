# Đọc và ghi tệp

## Vì sao cần tệp?

Biến chỉ sống khi chương trình đang chạy. Muốn lần sau mở lại vẫn còn dữ liệu thì phải ghi ra **tệp**.

## Ghi tệp

```python
with open("ghi_chu.txt", "w", encoding="utf-8") as f:
    f.write("Học Python buổi 5\n")
    f.write("Ôn lại danh sách\n")
```

- `"w"`: ghi mới, **xóa nội dung cũ**. `"a"`: ghi thêm vào cuối.
- `encoding="utf-8"` để tiếng Việt không bị lỗi phông.
- `with` tự đóng tệp khi ra khỏi khối, kể cả khi có lỗi.

## Đọc tệp

```python
with open("ghi_chu.txt", "r", encoding="utf-8") as f:
    for dong in f:
        print(dong.strip())
```

`strip()` bỏ ký tự xuống dòng ở cuối mỗi dòng.

## Tệp chưa tồn tại

```python
def doc_tat_ca(duong_dan):
    try:
        with open(duong_dan, encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError:
        return ""
```

## Tệp CSV

CSV là bảng dạng văn bản, mỗi dòng một bản ghi, Excel mở được. Python có sẵn module `csv`:

```python
import csv

hoc_vien = [["Lan", 9.0], ["Minh", 7.5]]

with open("diem.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["ten", "diem"])
    writer.writerows(hoc_vien)

with open("diem.csv", newline="", encoding="utf-8") as f:
    for dong in csv.DictReader(f):
        print(dong["ten"], float(dong["diem"]))
```

Đọc từ CSV ra cũng là **chuỗi**, nhớ ép kiểu trước khi tính.

## Bài tập

1. Ghi 5 việc cần làm vào tệp, mỗi việc một dòng, rồi đọc ra kèm số thứ tự.
2. Thêm việc mới mà không làm mất việc cũ.
3. Từ `diem.csv`, tính điểm trung bình cả lớp.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
