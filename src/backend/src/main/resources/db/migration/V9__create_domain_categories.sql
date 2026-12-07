-- 9 lĩnh vực của Trung tâm Tin học SPACE-X (D42 mục 8, D45). Không sửa V6: nhóm "Khóa cho thiếu niên" của 31 bài Tin học
-- cũ được thay bằng "Tin học phổ thông" bằng dữ liệu mới ở đây.
-- DDL của MySQL không rollback được nên file này chỉ có câu lệnh dữ liệu và chạy được với mọi dữ liệu hợp lệ đang có:
-- Admin có thể đã đổi tên hoặc xóa nhóm cũ, hay đã tự tạo một nhóm trùng slug.

-- INSERT IGNORE: nhóm nào trùng slug (do Admin tạo trước) thì giữ nguyên, không làm hỏng migration.
INSERT IGNORE INTO categories (slug, name, sort_order) VALUES
    ('tin-hoc-van-phong', 'Tin học văn phòng', 1),
    ('lap-trinh', 'Lập trình', 2),
    ('thiet-ke-web', 'Thiết kế web', 3),
    ('do-hoa-da-phuong-tien', 'Đồ họa đa phương tiện', 4),
    ('phan-tich-du-lieu', 'Phân tích dữ liệu', 5),
    ('tri-tue-nhan-tao-ung-dung', 'Trí tuệ nhân tạo ứng dụng', 6),
    ('mang-may-tinh-va-he-thong', 'Mạng máy tính và hệ thống', 7),
    ('kiem-thu-phan-mem', 'Kiểm thử phần mềm', 8),
    ('tin-hoc-pho-thong', 'Tin học phổ thông', 9);

-- Các khóa Tin học cũ chuyển sang nhóm mới. Không có nhóm cũ thì không dòng nào bị đổi.
UPDATE courses
SET category_id = (SELECT id FROM categories WHERE slug = 'tin-hoc-pho-thong')
WHERE category_id = (SELECT id FROM categories WHERE slug = 'khoa-cho-thieu-nien');

-- Nhóm cũ chỉ bị bỏ khi đã trống; còn khóa thì giữ lại để không mất dữ liệu (khóa học có khóa ngoại RESTRICT).
DELETE FROM categories
WHERE slug = 'khoa-cho-thieu-nien'
  AND NOT EXISTS (SELECT 1 FROM courses WHERE courses.category_id = categories.id);
