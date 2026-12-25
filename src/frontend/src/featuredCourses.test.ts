import { describe, expect, it } from 'vitest'
import type { CatalogCourse } from './catalogApi'
import { featured } from './featuredCourses'

function khoa(id: number, slug: string, accessType: 'FREE' | 'PAID' = 'FREE'): CatalogCourse {
  return {
    id,
    slug,
    title: slug,
    description: null,
    lessonCount: 1,
    category: { id: 1, slug: 'nhom', name: 'Nhóm' },
    level: 'BASIC',
    totalHours: 0,
    tuitionVnd: 0,
    accessType,
  }
}

const slugs = (courses: CatalogCourse[]) => courses.map((course) => course.slug)

describe('featured — khóa nổi bật ở trang chủ', () => {
  it('hàng đầu Tin học 10, 11, 12; hàng sau Python, SQL, Excel, bất kể thứ tự trả về', () => {
    const all = [
      khoa(1, 'excel-van-phong', 'PAID'),
      khoa(2, 'tin-hoc-6'),
      khoa(3, 'sql-nhap-mon', 'PAID'),
      khoa(4, 'tin-hoc-12'),
      khoa(5, 'python-co-ban', 'PAID'),
      khoa(6, 'tin-hoc-10'),
      khoa(7, 'tin-hoc-11'),
    ]

    expect(slugs(featured(all))).toEqual([
      'tin-hoc-10',
      'tin-hoc-11',
      'tin-hoc-12',
      'python-co-ban',
      'sql-nhap-mon',
      'excel-van-phong',
    ])
  })

  it('thiếu khóa nào thì lấy khóa khác bù vào, khóa trả phí trước', () => {
    const all = [khoa(1, 'tin-hoc-6'), khoa(2, 'tin-hoc-10'), khoa(3, 'excel-thuc-hanh', 'PAID'), khoa(4, 'tin-hoc-7')]

    expect(slugs(featured(all))).toEqual(['tin-hoc-10', 'excel-thuc-hanh', 'tin-hoc-6', 'tin-hoc-7'])
  })

  it('không có khóa nào thì rỗng', () => {
    expect(featured([])).toEqual([])
  })
})
