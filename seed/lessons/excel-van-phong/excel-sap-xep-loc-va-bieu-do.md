# Excel: sắp xếp, lọc dữ liệu và vẽ biểu đồ

## Sắp xếp

Chọn một ô trong cột cần xếp rồi vào **Data > Sort A to Z** (tăng dần) hoặc **Sort Z to A** (giảm dần). Excel sẽ xếp **cả dòng** theo cột đó nên dữ liệu không bị lệch hàng.

Muốn xếp theo nhiều tiêu chí (ví dụ phòng ban trước, rồi lương giảm dần), dùng **Data > Sort**, bấm Add Level và chọn từng cột.

Lưu ý: nếu vùng dữ liệu có ô gộp hoặc dòng trống, Excel có thể chỉ xếp một phần. Hãy đảm bảo bảng liền mạch, hoặc chuyển thành Table.

## Lọc

Bật **Data > Filter**, mỗi tiêu đề cột có một nút mũi tên. Bấm vào để:

- chọn hiển thị một vài giá trị (ví dụ chỉ phòng "Kinh doanh");
- lọc số lớn hơn, nhỏ hơn hoặc nằm giữa một khoảng;
- lọc ngày theo tháng, quý, năm.

Lọc **chỉ ẩn** các dòng không phù hợp, không xóa. Bỏ lọc là dữ liệu hiện lại. Các hàm như `SUBTOTAL(109, D2:D50)` chỉ cộng các dòng đang hiển thị, khác với `SUM` cộng cả dòng đã ẩn.

## Tô màu theo điều kiện

Chọn vùng, vào **Home > Conditional Formatting** để tô tự động, ví dụ ô lương dưới 10 triệu màu vàng, điểm dưới 5 màu đỏ. Khi dữ liệu đổi, màu đổi theo.

## Vẽ biểu đồ

1. Chọn vùng dữ liệu cần vẽ, gồm cả tiêu đề (ví dụ tên phòng ban và tổng lương).
2. Vào **Insert** và chọn loại biểu đồ.
3. Đặt tiêu đề, bật nhãn dữ liệu nếu cần.

Chọn loại biểu đồ theo mục đích:

| Muốn thể hiện | Loại nên dùng |
|---|---|
| So sánh giữa các nhóm | Cột (Column) hoặc thanh ngang (Bar) |
| Thay đổi theo thời gian | Đường (Line) |
| Tỷ trọng của các phần trong một tổng (ít phần) | Tròn (Pie) |

Một biểu đồ tốt có tiêu đề rõ, trục có tên đơn vị, không quá nhiều màu và không dùng hiệu ứng 3D làm méo số liệu.

## PivotTable: tổng hợp nhanh

Chọn một ô trong bảng, vào **Insert > PivotTable**. Kéo trường "Phòng ban" vào ô Rows và "Lương" vào ô Values, bạn có ngay bảng tổng lương từng phòng mà không cần viết công thức. Kéo thêm trường khác vào Columns để chia nhỏ hơn. Dữ liệu gốc đổi thì nhấn **Refresh** để cập nhật.

## Bài tập

1. Xếp bảng nhân viên theo phòng ban, trong từng phòng xếp theo lương giảm dần.
2. Lọc ra những người vào làm trong năm 2024.
3. Vẽ biểu đồ cột tổng lương theo phòng ban, rồi thử tạo cùng số liệu đó bằng PivotTable.

> Bài viết do Trung tâm Tin học SPACE-X (trung tâm hư cấu của một đồ án sinh viên) soạn bằng lời mới cho khóa này, không sao chép sách hay website khác.
