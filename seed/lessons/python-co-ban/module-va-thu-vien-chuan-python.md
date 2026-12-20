# Module và thư viện chuẩn

## Module là gì?

Một tệp `.py` chứa hàm và biến để nơi khác dùng lại gọi là **module**. Python cài sẵn rất nhiều module, gọi chung là **thư viện chuẩn**.

## Các cách import

```python
import math
print(math.sqrt(16))        # 4.0

from math import pi, ceil
print(ceil(7 / 3), pi)      # 3 3.141592653589793

import datetime as dt
print(dt.date(2026, 1, 1))  # 2026-01-01
```

## Vài module hay dùng

| Module | Dùng để | Ví dụ |
|---|---|---|
| `math` | toán học | `math.floor(7.8)` |
| `random` | số ngẫu nhiên | `random.randint(1, 6)` |
| `datetime` | ngày giờ | `datetime.date.today()` |
| `statistics` | thống kê | `statistics.mean([7, 9])` |

## Tính số ngày giữa hai mốc

```python
from datetime import date

khai_giang = date(2026, 3, 2)
thi = date(2026, 5, 15)
print((thi - khai_giang).days)   # 74
```

## Tự viết module

Tạo tệp `tien_ich.py`:

```
def dinh_dang_tien(so):
    return f"{so:,}".replace(",", ".") + " đ"
```

Trong tệp khác cùng thư mục:

```
from tien_ich import dinh_dang_tien
print(dinh_dang_tien(1500000))   # 1.500.000 đ
```

Đừng đặt tên tệp của mình trùng tên module có sẵn (ví dụ `random.py`), nếu không Python sẽ nạp nhầm tệp của bạn.

## Thư viện ngoài

Thư viện không có sẵn được cài bằng lệnh `pip install ten-thu-vien` trong terminal. Chỉ cài thư viện bạn biết rõ nguồn gốc.

## Bài tập

1. Viết chương trình tung xúc xắc 100 lần và đếm số lần ra mặt 6.
2. Nhập ngày sinh, in số ngày bạn đã sống.
3. Tách các hàm tính diện tích vào module `hinh_hoc.py` và gọi từ tệp chính.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
