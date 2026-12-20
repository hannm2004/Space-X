import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCategories, type CatalogCourse } from './catalogApi'
import { CategoryTiles, LatestNews, LearningSteps } from './HomeSections'

vi.mock('./catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))

const NHOM = [
  { id: 1, slug: 'lap-trinh', name: 'Lập trình' },
  { id: 2, slug: 'thiet-ke-web', name: 'Thiết kế web' },
]

function ve(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

beforeEach(() => {
  vi.mocked(fetchCategories).mockReset()
  vi.mocked(fetchCategories).mockResolvedValue(NHOM)
})

describe('CategoryTiles', () => {
  const khoa = [{ category: NHOM[0] }, { category: NHOM[0] }] as CatalogCourse[]

  it('mỗi lĩnh vực là một ô dẫn tới danh sách đã lọc, kèm số khóa thật', async () => {
    ve(<CategoryTiles courses={khoa} />)

    const lapTrinh = await screen.findByRole('link', { name: /Lập trình/ })
    expect(lapTrinh.getAttribute('href')).toBe('/danh-sach-khoa-hoc?nhom=lap-trinh')
    expect(within(lapTrinh).getByText('2 khóa học')).not.toBeNull()
    expect(within(screen.getByRole('link', { name: /Thiết kế web/ })).getByText('Chưa có khóa')).not.toBeNull()
  })

  it('không tải được lĩnh vực thì ẩn cả mục, không báo lỗi', async () => {
    vi.mocked(fetchCategories).mockRejectedValue(new Error('mạng'))

    const { container } = ve(<CategoryTiles courses={khoa} />)

    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(container.textContent).toBe('')
  })
})

describe('LearningSteps', () => {
  it('nói bốn bước học theo đúng thứ tự', () => {
    ve(<LearningSteps />)

    const buoc = within(screen.getByRole('list', { name: 'Các bước học' })).getAllByRole('listitem')
    expect(buoc.map((li) => li.querySelector('h3')?.textContent)).toEqual([
      'Chọn khóa học',
      'Ghi danh',
      'Đọc bài và làm bài tập',
      'Theo dõi tiến độ',
    ])
  })
})

describe('LatestNews', () => {
  it('hiện ba bài mới nhất, mỗi bài dẫn tới trang bài viết', () => {
    ve(<LatestNews />)

    const links = within(screen.getByRole('list', { name: 'Tin mới' })).getAllByRole('link')
    expect(links).toHaveLength(3)
    for (const link of links) expect(link.getAttribute('href')).toMatch(/^\/tin-tuc\//)
    expect(screen.getByRole('link', { name: 'Xem tất cả tin' }).getAttribute('href')).toBe('/tin-tuc')
  })
})
