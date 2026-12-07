import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { fetchLessons, fetchProgress, type LessonSummary } from '../learningApi'
import { fetchModules } from '../moduleApi'
import { fetchMyCourses } from '../orderApi'
import { AuthContext } from '../useAuth'
import CoursePage from './CoursePage'

vi.mock('../catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))
vi.mock('../orderApi', () => ({ fetchMyCourses: vi.fn(), createOrder: vi.fn(), enrollFree: vi.fn() }))
vi.mock('../learningApi', () => ({ fetchLessons: vi.fn(), fetchProgress: vi.fn(), restartCourse: vi.fn() }))
vi.mock('../moduleApi', () => ({ fetchModules: vi.fn() }))

const KHOA: CatalogCourse = {
  id: 1,
  slug: 'excel',
  title: 'Excel văn phòng',
  description: null,
  lessonCount: 4,
  category: { id: 1, slug: 'tin-hoc-van-phong', name: 'Tin học văn phòng' },
  level: 'BASIC',
  totalHours: 8,
  tuitionVnd: 299000,
  accessType: 'PAID',
}

function bai(id: number, title: string, moduleId: number | null): LessonSummary {
  return { id, slug: `bai-${id}`, title, summary: null, moduleId }
}

function renderCourse() {
  return render(
    <MemoryRouter initialEntries={['/khoa-hoc/excel']}>
      <AuthContext.Provider
        value={{ state: { status: 'anonymous' }, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}
      >
        <Routes>
          <Route path="/khoa-hoc/:courseSlug" element={<CoursePage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function tenCacBai(danhSach: HTMLElement) {
  return within(danhSach)
    .getAllByRole('listitem')
    .map((li) => li.textContent)
}

beforeEach(() => {
  vi.mocked(fetchCatalog).mockResolvedValue([KHOA])
  vi.mocked(fetchMyCourses).mockResolvedValue([])
  vi.mocked(fetchProgress).mockResolvedValue([])
})

describe('CoursePage — module trong đề cương', () => {
  it('nhóm bài theo module theo thứ tự module, bài chưa gắn module nằm cuối dưới "Bài khác"', async () => {
    vi.mocked(fetchModules).mockResolvedValue([
      { id: 20, title: 'Nâng cao', sortOrder: 2 },
      { id: 10, title: 'Làm quen', sortOrder: 1 },
    ])
    vi.mocked(fetchLessons).mockResolvedValue([
      bai(1, 'Nhập liệu', 10),
      bai(2, 'Công thức', 10),
      bai(3, 'Hàm nâng cao', 20),
      bai(4, 'Bài lẻ', null),
    ])

    renderCourse()

    await screen.findByRole('heading', { level: 3, name: 'Làm quen' })
    const tieuDe = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(tieuDe).toEqual(['Làm quen', 'Nâng cao', 'Bài khác'])
    expect(tenCacBai(screen.getByRole('list', { name: 'Làm quen' }))).toEqual([
      expect.stringContaining('Nhập liệu'),
      expect.stringContaining('Công thức'),
    ])
    expect(tenCacBai(screen.getByRole('list', { name: 'Nâng cao' }))).toEqual([expect.stringContaining('Hàm nâng cao')])
    expect(tenCacBai(screen.getByRole('list', { name: 'Bài khác' }))).toEqual([expect.stringContaining('Bài lẻ')])
  })

  it('không hiện module chưa có bài nào được đăng', async () => {
    vi.mocked(fetchModules).mockResolvedValue([
      { id: 10, title: 'Làm quen', sortOrder: 1 },
      { id: 30, title: 'Chưa có bài', sortOrder: 2 },
    ])
    vi.mocked(fetchLessons).mockResolvedValue([bai(1, 'Nhập liệu', 10)])

    renderCourse()

    await screen.findByRole('heading', { level: 3, name: 'Làm quen' })
    expect(screen.queryByRole('heading', { level: 3, name: 'Chưa có bài' })).toBeNull()
    expect(screen.queryByRole('heading', { level: 3, name: 'Bài khác' })).toBeNull()
  })

  it('khóa không có module thì bài hiển thị phẳng như cũ, không có tiêu đề nhóm', async () => {
    vi.mocked(fetchModules).mockResolvedValue([])
    vi.mocked(fetchLessons).mockResolvedValue([bai(1, 'Nhập liệu', null), bai(2, 'Công thức', null)])

    renderCourse()

    await screen.findByText('Nhập liệu')
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
    expect(screen.getAllByRole('listitem').filter((li) => li.textContent?.includes('Công thức'))).toHaveLength(1)
  })

  it('không tải được module thì vẫn hiện bài phẳng, không báo lỗi cả trang', async () => {
    vi.mocked(fetchModules).mockRejectedValue(new Error('mất mạng'))
    vi.mocked(fetchLessons).mockResolvedValue([bai(1, 'Nhập liệu', 10)])

    renderCourse()

    expect(await screen.findByText('Nhập liệu')).not.toBeNull()
    expect(screen.queryByText('Không tải được khóa học.')).toBeNull()
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
  })
})
