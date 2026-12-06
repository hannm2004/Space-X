# Cài đặt Python và chương trình đầu tiên

## Python dùng để làm gì?

Python là ngôn ngữ lập trình có cú pháp gọn, dễ đọc, nên rất hợp cho người mới. Người ta dùng Python để tự động hóa việc lặp đi lặp lại, xử lý dữ liệu, viết website, làm trò chơi nhỏ, và là ngôn ngữ phổ biến trong phân tích dữ liệu và trí tuệ nhân tạo.

## Cài đặt

1. Vào trang chính thức **python.org**, mục Downloads, tải bản Python 3 mới nhất cho hệ điều hành của bạn.
2. Khi cài trên Windows, **tick ô "Add python.exe to PATH"** ở màn hình đầu tiên rồi bấm Install Now. Bỏ sót ô này là nguyên nhân hay gặp nhất khiến lệnh `python` không chạy được.
3. Mở Terminal (hoặc Command Prompt) và gõ:

```text
python --version
```

Nếu thấy dòng như `Python 3.12.4` là cài thành công. (Trên một số máy Linux, macOS lệnh là `python3`.)

## Nơi viết mã

Bạn có thể dùng **IDLE** (đi kèm khi cài Python) hoặc một trình soạn thảo như **Visual Studio Code**. Với người mới, IDLE là đủ: mở IDLE, chọn File > New File để viết chương trình, lưu với đuôi `.py`, rồi nhấn F5 để chạy.

## Chương trình đầu tiên

```python
print("Xin chào, Python!")
```

`print` là một **hàm** có sẵn, in những gì nằm trong ngoặc ra màn hình. Chữ nằm trong dấu nháy kép gọi là **chuỗi**. Bạn có thể in nhiều thứ:

```python
ten = "Lan"
print("Tên em là", ten)
print(2 + 3)
```

Kết quả:

```text
Tên em là Lan
5
```

## Chú thích

Dòng bắt đầu bằng `#` là **chú thích**: Python bỏ qua, chỉ để giải thích cho người đọc.

```python
# Tính diện tích hình chữ nhật
dai = 5
rong = 3
print("Diện tích:", dai * rong)
```

## Lỗi thường gặp

| Thông báo | Nguyên nhân hay gặp |
|---|---|
| `SyntaxError` | Thiếu dấu ngoặc hoặc dấu nháy |
| `NameError: name 'ten' is not defined` | Dùng tên biến chưa gán giá trị, hoặc gõ sai chữ hoa chữ thường |
| `IndentationError` | Thụt lề sai |

Khi gặp lỗi, hãy đọc **dòng cuối** của thông báo và số dòng được nêu; thường chỉ cần sửa một ký tự.

## Bài tập

1. In ra họ tên và lớp (hoặc nơi làm việc) của bạn trên hai dòng.
2. Tính và in chu vi hình chữ nhật có chiều dài 8, chiều rộng 5.
3. Cố ý bỏ một dấu ngoặc trong lệnh `print` và đọc thông báo lỗi.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
