import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { ApiError } from '../client'
import { fetchProgress } from '../learningApi'
import { fetchMyCourses } from '../orderApi'
import { AuthContext, type AuthState } from '../useAuth'
import MyCoursesPage from './MyCoursesPage'

vi.mock('../learningApi', () => ({ fetchProgress: vi.fn() }))
vi.mock('../orderApi', () => ({ fetchMyCourses: vi.fn() }))
vi.mock('../catalogApi', () => ({ fetchCatalog: vi.fn() }))

const fetchMyCoursesMock = vi.mocked(fetchMyCourses)
const fetchProgressMock = vi.mocked(fetchProgress)

const HOC_SINH: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Học sinh', email: 'hs@example.com', role: 'LEARNER' },
}

function ViTri() {
  const location = useLocation()
  return <p data-testid="vi-tri">{`${location.pathname} ${JSON.stringify(location.state)}`}</p>
}

function renderPage(auth: AuthState = HOC_SINH) {
  return render(
    <MemoryRouter initialEntries={['/khoa-hoc-cua-toi']}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Routes>
          <Route path="/khoa-hoc-cua-toi" element={<MyCoursesPage />} />
          <Route path="*" element={<ViTri />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchMyCoursesMock.mockReset()
  fetchProgressMock.mockReset()
  fetchProgressMock.mockResolvedValue([])
  vi.mocked(fetchCatalog).mockReset()
  vi.mocked(fetchCatalog).mockResolvedValue([])
})

describe('MyCoursesPage', () => {
  it('mỗi khóa đã ghi danh có liên kết, cách có quyền, tiến độ và "Học tiếp"', async () => {
    fetchMyCoursesMock.mockResolvedValue([
      { courseId: 7, courseSlug: 'excel', courseTitle: 'Excel', accessType: 'PAID', source: 'ORDER' },
      { courseId: 8, courseSlug: 'word', courseTitle: 'Word', accessType: 'FREE', source: 'FREE' },
    ])
    fetchProgressMock.mockResolvedValue([
      {
        courseId: 7,
        courseSlug: 'excel',
        courseTitle: 'Excel',
        completedLessons: 1,
        totalLessons: 4,
        percent: 25,
        continueLesson: { id: 2, slug: 'ham', title: 'Hàm' },
      },
    ])

    renderPage()

    const [excel, word] = await screen.findAllByRole('listitem')
    expect(within(excel).getByRole('link', { name: 'Excel' }).getAttribute('href')).toBe('/khoa-hoc/excel')
    expect(within(excel).getByText('Đã mua')).not.toBeNull()
    expect(await within(excel).findByText('1/4 bài hoàn thành')).not.toBeNull()
    expect(within(excel).getByRole('link', { name: 'Học tiếp: Hàm' }).getAttribute('href')).toBe('/bai/ham')
    expect(within(word).getByText('Miễn phí')).not.toBeNull()
    expect(within(word).queryByRole('link', { name: /Học tiếp/ })).toBeNull()
  })

  it('thẻ khóa có ảnh bìa của danh mục; khóa không còn trong danh mục thì dùng hình mặc định', async () => {
    fetchMyCoursesMock.mockResolvedValue([
      { courseId: 7, courseSlug: 'excel', courseTitle: 'Excel', accessType: 'PAID', source: 'ORDER' },
      { courseId: 8, courseSlug: 'word', courseTitle: 'Word', accessType: 'FREE', source: 'FREE' },
    ])
    vi.mocked(fetchCatalog).mockResolvedValue([
      { slug: 'excel', coverImageUrl: '/api/courses/excel/cover?v=1' } as CatalogCourse,
    ])

    renderPage()

    const [excel, word] = await screen.findAllByRole('listitem')
    await vi.waitFor(() =>
      expect(excel.querySelector('img')?.getAttribute('src')).toBe('/api/courses/excel/cover?v=1'),
    )
    expect(within(word).getByTestId('course-cover').dataset.kind).toBe('generated')
  })

  it('lỗi tiến độ không làm mất danh sách khóa', async () => {
    fetchMyCoursesMock.mockResolvedValue([
      { courseId: 7, courseSlug: 'excel', courseTitle: 'Excel', accessType: 'PAID', source: 'ADMIN' },
    ])
    fetchProgressMock.mockRejectedValue(new ApiError(502, 'x'))

    renderPage()

    expect(await screen.findByRole('link', { name: 'Excel' })).not.toBeNull()
    expect(screen.getByText('Được cấp')).not.toBeNull()
  })

  it('chưa ghi danh khóa nào thì mời xem danh sách khóa', async () => {
    fetchMyCoursesMock.mockResolvedValue([])

    renderPage()

    expect(await screen.findByText('Bạn chưa ghi danh khóa nào.')).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Xem danh sách khóa học' }).getAttribute('href')).toBe(
      '/danh-sach-khoa-hoc',
    )
  })

  it('có liên kết tới đơn hàng của tôi', async () => {
    fetchMyCoursesMock.mockResolvedValue([])

    renderPage()

    expect((await screen.findByRole('link', { name: 'Đơn hàng của tôi' })).getAttribute('href')).toBe('/don-hang')
  })

  it('tải lỗi thì báo lỗi kèm Thử lại', async () => {
    fetchMyCoursesMock.mockRejectedValue(new ApiError(502, 'x'))

    renderPage()

    expect(await screen.findByText('Không tải được khóa học của bạn.')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Thử lại' })).not.toBeNull()
  })

  it('khách được chuyển sang đăng nhập, không gọi API', async () => {
    renderPage({ status: 'anonymous' })

    expect((await screen.findByTestId('vi-tri')).textContent).toBe('/dang-nhap {"from":"/khoa-hoc-cua-toi"}')
    expect(fetchMyCoursesMock).not.toHaveBeenCalled()
  })
})
