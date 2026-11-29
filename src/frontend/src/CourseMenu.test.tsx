import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, fetchCategories, type CatalogCourse } from './catalogApi'
import CourseMenu from './CourseMenu'

vi.mock('./catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))

function khoa(id: number, title: string, accessType: 'FREE' | 'PAID'): CatalogCourse {
  return {
    id,
    slug: `k${id}`,
    title,
    description: null,
    coverImageUrl: null,
    lessonCount: 1,
    category: { id: 1, slug: 'a', name: 'Nhóm' },
    level: 'BASIC',
    totalHours: 0,
    tuitionVnd: accessType === 'PAID' ? 100000 : 0,
    accessType,
  }
}

beforeEach(() => {
  vi.mocked(fetchCategories).mockReset()
  vi.mocked(fetchCatalog).mockReset()
  vi.mocked(fetchCategories).mockResolvedValue([
    { id: 1, slug: 'lap-trinh', name: 'Lập trình' },
    { id: 2, slug: 'van-phong', name: 'Tin học văn phòng' },
  ])
  vi.mocked(fetchCatalog).mockResolvedValue([
    khoa(1, 'Miễn phí A', 'FREE'),
    ...Array.from({ length: 9 }, (_, i) => khoa(i + 2, `Trả phí ${i + 1}`, 'PAID')),
  ])
})

function renderMenu() {
  return render(
    <MemoryRouter>
      <CourseMenu active={false} />
      <Link to="/khac">đi chỗ khác</Link>
    </MemoryRouter>,
  )
}

const nut = () => screen.getByRole('button', { name: 'Mở danh mục khóa học' })

describe('CourseMenu', () => {
  it('đóng thì chỉ có liên kết "Khóa học", chưa tải gì', () => {
    renderMenu()

    expect(screen.getByRole('link', { name: 'Khóa học' }).getAttribute('href')).toBe('/danh-sach-khoa-hoc')
    expect(nut().getAttribute('aria-expanded')).toBe('false')
    expect(fetchCategories).not.toHaveBeenCalled()
    expect(fetchCatalog).not.toHaveBeenCalled()
  })

  it('mở ra có các lĩnh vực và tối đa tám khóa nổi bật, ưu tiên khóa trả phí', async () => {
    renderMenu()

    fireEvent.click(nut())

    const linhVuc = within(await screen.findByRole('list', { name: 'Lĩnh vực đào tạo' }))
    expect(linhVuc.getByRole('link', { name: 'Lập trình' }).getAttribute('href')).toBe(
      '/danh-sach-khoa-hoc?nhom=lap-trinh',
    )
    const noiBat = within(screen.getByRole('list', { name: 'Khóa học nổi bật' }))
    expect(noiBat.getAllByRole('link')).toHaveLength(8)
    expect(noiBat.queryByRole('link', { name: 'Miễn phí A' })).toBeNull()
    expect(screen.getByRole('link', { name: /Xem tất cả khóa học/ })).not.toBeNull()
    expect(nut().getAttribute('aria-expanded')).toBe('true')
  })

  it('đóng bằng Esc (trả focus về nút), bấm ra ngoài, hoặc khi chuyển trang', async () => {
    renderMenu()
    const mo = async () => {
      fireEvent.click(nut())
      await screen.findByRole('list', { name: 'Lĩnh vực đào tạo' })
    }
    const daDong = () => waitFor(() => expect(screen.queryByRole('list', { name: 'Lĩnh vực đào tạo' })).toBeNull())

    await mo()
    fireEvent.keyDown(screen.getByRole('list', { name: 'Lĩnh vực đào tạo' }), { key: 'Escape' })
    await daDong()
    expect(document.activeElement).toBe(nut())

    await mo()
    fireEvent.mouseDown(document.body)
    await daDong()

    await mo()
    fireEvent.click(screen.getByRole('link', { name: 'đi chỗ khác' }))
    await daDong()
  })
})
