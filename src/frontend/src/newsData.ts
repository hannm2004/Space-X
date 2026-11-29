// Bài viết mẫu cố định của đồ án (D42): trung tâm hư cấu, nội dung tự viết. Muốn thêm bài thì thêm vào mảng này.
export type Article = {
  slug: string
  title: string
  date: string
  tag: string
  summary: string
  body: string
}

export const ARTICLES: Article[] = [
  {
    slug: 'bat-dau-voi-tin-hoc-van-phong',
    title: 'Tự học tin học văn phòng: nên bắt đầu từ đâu',
    date: '2026-11-28',
    tag: 'Tin học văn phòng',
    summary: 'Một thứ tự học gọn cho người mới: soạn thảo, bảng tính rồi trình chiếu, mỗi bước có việc thật để tập.',
    body: `Người mới thường mở cả ba phần mềm cùng lúc rồi bỏ cuộc. Học lần lượt sẽ nhẹ hơn.

## Soạn thảo trước

Tập định dạng bằng **kiểu (style)** thay vì chỉnh tay từng đoạn. Việc tập: trình bày một đơn xin nghỉ học một trang.

## Bảng tính sau đó

Hiểu địa chỉ ô, công thức và vài hàm tổng hợp. Việc tập: lập bảng chi tiêu của một tháng.

## Trình chiếu cuối cùng

Mỗi trang một ý, chữ to, ít chữ. Việc tập: trình bày lại bảng chi tiêu trong năm trang.`,
  },
  {
    slug: 'lo-trinh-tu-hoc-lap-trinh',
    title: 'Lộ trình tự học lập trình cho người chưa biết gì',
    date: '2026-11-26',
    tag: 'Lập trình',
    summary: 'Học một ngôn ngữ đủ sâu, viết chương trình nhỏ mỗi ngày và đọc lỗi cẩn thận quan trọng hơn học nhiều thứ.',
    body: `## Chọn một ngôn ngữ

Chọn một ngôn ngữ dễ đọc như Python và ở lại với nó đủ lâu.

## Nắm bốn khối cơ bản

Biến, điều kiện, vòng lặp và hàm. Hầu hết chương trình đầu tiên chỉ cần chừng đó.

## Đọc thông báo lỗi

Đọc dòng cuối trước, xem số dòng, rồi thử đoán nguyên nhân trước khi tìm trên mạng.

## Làm dự án nhỏ

Máy tính tiền điện, trò đoán số, danh sách việc cần làm: nhỏ nhưng làm xong.`,
  },
  {
    slug: 'nam-thoi-quen-an-toan-thong-tin',
    title: 'Năm thói quen giữ an toàn cho tài khoản của bạn',
    date: '2026-11-24',
    tag: 'An toàn thông tin',
    summary: 'Mật khẩu riêng cho từng nơi, bật xác thực hai bước và dừng lại một chút trước khi bấm liên kết lạ.',
    body: `## Mỗi nơi một mật khẩu

Lộ ở một trang thì các trang khác vẫn an toàn. Trình quản lý mật khẩu giúp bạn nhớ.

## Bật xác thực hai bước

Mã thứ hai chặn được phần lớn việc chiếm tài khoản khi mật khẩu bị lộ.

## Kiểm địa chỉ trang

Nhìn kỹ tên miền trước khi nhập mật khẩu.

## Cẩn thận tin giục gấp

Tin nhắn bắt làm ngay thường là dấu hiệu lừa đảo.

## Cập nhật phần mềm

Bản cập nhật vá những lỗ hổng đã được biết.`,
  },
  {
    slug: 'hoc-cung-tro-ly-ai',
    title: 'Hỏi trợ lý AI của Space-X sao cho hiệu quả',
    date: '2026-11-22',
    tag: 'Trợ lý AI',
    summary: 'Trợ lý trả lời dựa trên khóa học và bài bạn được đọc, kèm nguồn. Hỏi cụ thể và mở nguồn để kiểm lại.',
    body: `## Trợ lý biết gì

Thông tin các khóa đang mở, nội dung bài bạn được quyền đọc, cách thanh toán và liên hệ. Không tìm thấy thì trợ lý nói không tìm thấy.

## Hỏi cụ thể

"Mạng LAN khác Internet thế nào?" tốt hơn "Giảng về mạng đi".

## Luôn mở nguồn

Bấm vào số trích dẫn để đọc đúng mục trong bài. Trợ lý có thể sai.

## Đừng gửi thông tin cá nhân

Không gõ số điện thoại, email hay mật khẩu vào khung chat.`,
  },
  {
    slug: 'doc-du-lieu-tu-bang-tinh',
    title: 'Từ bảng tính đến biểu đồ: đọc dữ liệu cho đúng',
    date: '2026-11-20',
    tag: 'Phân tích dữ liệu',
    summary: 'Làm sạch dữ liệu trước, chọn biểu đồ theo câu hỏi, và đừng cắt trục để làm chênh lệch trông lớn hơn.',
    body: `## Làm sạch trước

Một cột một loại dữ liệu, không gộp ô, không để dòng trống giữa bảng.

## Đặt câu hỏi rồi mới vẽ

So sánh thì dùng cột; theo thời gian thì dùng đường; tỷ lệ phần trăm của ít nhóm mới dùng hình tròn.

## Trung thực với trục

Cột nên bắt đầu từ 0. Cắt trục làm người xem hiểu sai mức chênh lệch.`,
  },
]
