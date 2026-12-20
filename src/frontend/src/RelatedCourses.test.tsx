import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { CatalogCourse } from './catalogApi'
import RelatedCourses from './RelatedCourses'

function khoa(id: number, categoryId: number): CatalogCourse {
  return {
    id,
    slug: `khoa-${id}`,
    title: `Khóa ${id}`,
    description: null,
    coverImageUrl: null,
    lessonCount: 1,
    category: { id: categoryId, slug: `nhom-${categoryId}`, name: `Nhóm ${categoryId}` },
    level: 'BASIC',
    totalHours: 0,
    tuitionVnd: 0,
    accessType: 'FREE',
  }
}

const ve = (courses: CatalogCourse[], current: CatalogCourse) =>
  render(
    <MemoryRouter>
      <RelatedCourses courses={courses} current={current} />
    </MemoryRouter>,
  )

describe('RelatedCourses', () => {
  it('gợi ý tối đa bốn khóa khác, cùng lĩnh vực đứng trước', () => {
    const hienTai = khoa(1, 1)
    ve([hienTai, khoa(2, 2), khoa(3, 2), khoa(4, 1), khoa(5, 2), khoa(6, 2)], hienTai)

    const muc = within(screen.getByRole('region', { name: 'Khóa học khác' }))
    expect(muc.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Khóa 4',
      'Khóa 2',
      'Khóa 3',
      'Khóa 5',
    ])
  })

  it('khác lĩnh vực thì khóa cùng loại (miễn phí hay trả phí) đứng trước', () => {
    const traPhi = (id: number, categoryId: number): CatalogCourse => ({ ...khoa(id, categoryId), accessType: 'PAID' })
    const hienTai = traPhi(1, 1)
    ve([hienTai, khoa(2, 2), traPhi(3, 3), khoa(4, 2), traPhi(5, 4)], hienTai)

    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Khóa 3',
      'Khóa 5',
      'Khóa 2',
      'Khóa 4',
    ])
  })

  it('không còn khóa nào khác thì không hiện mục này', () => {
    const hienTai = khoa(1, 1)
    const { container } = ve([hienTai], hienTai)

    expect(container.textContent).toBe('')
  })
})
