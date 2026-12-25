import type { CatalogCourse } from './catalogApi'

// Hàng đầu là ba khóa Tin học 10, 11, 12; hàng sau là Python, SQL, Excel. Thiếu khóa nào thì lấy khóa khác bù vào:
// khóa trả phí trước (giống menu "Khóa học"), trong mỗi loại giữ thứ tự do Admin đặt.
const FEATURED_SLUGS = ['tin-hoc-10', 'tin-hoc-11', 'tin-hoc-12', 'python-co-ban', 'sql-nhap-mon', 'excel-van-phong']

export function featured(courses: CatalogCourse[]): CatalogCourse[] {
  const wanted = FEATURED_SLUGS.map((slug) => courses.find((course) => course.slug === slug))
  const spare = courses
    .filter((course) => !FEATURED_SLUGS.includes(course.slug))
    .sort((a, b) => Number(a.accessType === 'FREE') - Number(b.accessType === 'FREE'))
  return wanted.map((course) => course ?? spare.shift()).filter((course): course is CatalogCourse => course !== undefined)
}
