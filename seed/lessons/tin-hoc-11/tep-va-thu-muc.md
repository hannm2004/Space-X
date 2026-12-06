# Tệp và thư mục

## Tệp và thư mục

- **Tệp** là một đơn vị lưu trữ dữ liệu có tên, ví dụ `bao-cao.docx`, `anh-lop.png`.
- **Thư mục** là nơi chứa tệp và các thư mục con, giúp sắp xếp gọn gàng.

Các thư mục lồng nhau tạo thành **cây thư mục**:

```text
Hoc-tap/
├── Tin-hoc/
│   ├── bai-tap-1.docx
│   └── du-an/
│       └── bao-cao.pdf
└── Toan/
    └── de-cuong.docx
```

## Tên tệp và phần mở rộng

Tên tệp thường có hai phần: tên và **phần mở rộng** (sau dấu chấm). Phần mở rộng cho biết loại tệp, như `.txt` (văn bản thuần), `.png` (ảnh), `.pdf` (tài liệu).

Nên đặt tên ngắn gọn, nói rõ nội dung và tránh ký tự đặc biệt như `/ \ : * ? " < > |` vì hệ điều hành không cho phép hoặc dễ gây lỗi. Khi có nhiều phiên bản, thêm ngày hoặc số phiên bản vào tên, ví dụ `bao-cao-2026-12-01.docx`, thay vì đặt `bao-cao-moi-nhat-that-su.docx`.

## Đường dẫn

**Đường dẫn** chỉ ra vị trí của tệp trong cây thư mục.

- **Đường dẫn tuyệt đối** bắt đầu từ gốc: `C:\Hoc-tap\Tin-hoc\du-an\bao-cao.pdf`.
- **Đường dẫn tương đối** tính từ thư mục hiện tại: nếu đang ở `Tin-hoc`, tệp trên có đường dẫn `du-an\bao-cao.pdf`.

Trên Windows dùng dấu gạch chéo ngược `\` để ngăn cách, còn Linux, macOS và địa chỉ web dùng dấu gạch chéo `/`.

## Các thao tác thường làm

| Thao tác | Ý nghĩa |
|---|---|
| Sao chép | Tạo thêm một bản ở nơi khác, bản gốc còn nguyên |
| Di chuyển | Chuyển tệp sang nơi khác, nơi cũ không còn |
| Đổi tên | Giữ nội dung, đổi tên (nên giữ nguyên phần mở rộng) |
| Xóa | Đưa vào thùng rác, còn lấy lại được cho đến khi dọn thùng rác |

## Thói quen tốt

- Gom tệp cùng chủ đề vào cùng thư mục, đặt tên thư mục theo môn hoặc dự án.
- Đừng để mọi thứ ở màn hình nền; màn hình nền lộn xộn làm máy chậm và khó tìm.
- **Sao lưu** những tệp quan trọng sang nơi thứ hai (ổ đĩa ngoài hoặc dịch vụ lưu trữ trực tuyến). Một tệp chỉ có một bản thì mất khi ổ đĩa hỏng.

## Kiểm tra nhanh

1. Nêu hai ký tự không nên dùng trong tên tệp.
2. Đường dẫn tuyệt đối và tương đối khác nhau ở điểm nào?
3. Nên làm gì với bài tập cuối kỳ quan trọng để tránh mất dữ liệu?

**Gợi ý.** (1) Ví dụ `/` và `?`. (2) Tuyệt đối bắt đầu từ gốc ổ đĩa, tương đối tính từ thư mục đang đứng. (3) Sao lưu sang ít nhất một nơi khác.

> Bài viết bám theo khung Chương trình giáo dục phổ thông 2018 môn Tin học (Thông tư 32/2018/TT-BGDĐT). Nội dung được soạn lại bằng lời mới, không sao chép sách giáo khoa.
