import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../client'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { fetchLessons, fetchProgress, restartCourse } from '../learningApi'
import { fetchMyCourses } from '../orderApi'
import { AuthContext, type AuthState } from '../useAuth'
import CoursePage from './CoursePage'

vi.mock('../catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))
vi.mock('../orderApi', () => ({ fetchMyCourses: vi.fn(), createOrder: vi.fn(), enrollFree: vi.fn() }))
vi.mock('../learningApi', () => ({
  fetchLessons: vi.fn(),
  fetchProgress: vi.fn(),
  restartCourse: vi.fn(),
}))

const fetchCatalogMock = vi.mocked(fetchCatalog)
const fetchLessonsMock = vi.mocked(fetchLessons)
const fetchProgressMock = vi.mocked(fetchProgress)
const restartCourseMock = vi.mocked(restartCourse)

const ANONYMOUS: AuthState = { status: 'anonymous' }


// Phần danh mục mà các test ở đây không quan tâm.
function khoaDanhMuc(them: Partial<CatalogCourse> & Pick<CatalogCourse, 'id' | 'slug' | 'title'>): CatalogCourse {
  return {
    description: null,
    lessonCount: 0,
    category: { id: 1, slug: 'thieu-nien', name: 'Khóa cho thiếu niên' },
    level: 'BASIC',
    totalHours: 0,
    tuitionVnd: 0,
    accessType: 'FREE',
    ...them,
  }
}

const COURSES = [
  khoaDanhMuc({ id: 1, slug: 'tin-hoc-10', title: 'Tin học 10', description: 'Khóa học lớp 10', lessonCount: 2 }),
  khoaDanhMuc({ id: 2, slug: 'tin-hoc-11', title: 'Tin học 11' }),
]

function renderCourse(path = '/khoa-hoc/tin-hoc-10', auth: AuthState = ANONYMOUS) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Routes>
          <Route path="/khoa-hoc/:courseSlug" element={<CoursePage />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(fetchMyCourses).mockResolvedValue([])
  fetchCatalogMock.mockReset()
  fetchLessonsMock.mockReset()
  fetchProgressMock.mockReset()
  restartCourseMock.mockReset()
  fetchCatalogMock.mockResolvedValue(COURSES)
  fetchProgressMock.mockResolvedValue([])
  restartCourseMock.mockResolvedValue(undefined)
})

describe('CoursePage — ảnh bìa khóa học', () => {
  it('đầu trang khóa hiện ảnh bìa của khóa', async () => {
    fetchCatalogMock.mockResolvedValue([
      { ...COURSES[0], coverImageUrl: '/api/courses/tin-hoc-10/cover?v=3' },
      COURSES[1],
    ])
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    await screen.findByRole('heading', { level: 1, name: 'Tin học 10' })
    const cover = screen.getAllByTestId('course-cover')[0]
    expect(cover.querySelector('img')?.getAttribute('src')).toBe('/api/courses/tin-hoc-10/cover?v=3')
    // Ảnh nằm ngay màn hình đầu: tải ngay, không tải lười.
    expect(cover.querySelector('img')?.getAttribute('loading')).toBe('eager')
  })

  it('khóa chưa có ảnh bìa riêng thì đầu trang hiện ảnh minh họa theo slug', async () => {
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    await screen.findByRole('heading', { level: 1, name: 'Tin học 10' })
    expect(screen.getAllByTestId('course-cover')[0].getAttribute('data-kind')).toBe('photo')
  })
})

describe('CoursePage', () => {
  it('hiện "đang tải" trong lúc chờ', () => {
    fetchLessonsMock.mockReturnValue(new Promise(() => {}))

    renderCourse()

    expect(screen.getByText('Đang tải khóa học...')).not.toBeNull()
  })

  it('hiện tên khóa, mô tả và danh sách bài có tóm tắt, mỗi bài là một liên kết', async () => {
    fetchLessonsMock.mockResolvedValue([
      { id: 1, slug: 'thong-tin-va-du-lieu', title: 'Thông tin và dữ liệu', summary: 'Phân biệt thông tin và dữ liệu' },
      { id: 2, slug: 'mang-may-tinh', title: 'Mạng máy tính', summary: null },
    ])

    renderCourse()

    expect(await screen.findByRole('heading', { level: 1, name: 'Tin học 10' })).not.toBeNull()
    expect(screen.getByText('Khóa học lớp 10')).not.toBeNull()
    const first = screen.getByRole('link', { name: /Thông tin và dữ liệu/ })
    expect(first.getAttribute('href')).toBe('/bai/thong-tin-va-du-lieu')
    expect(screen.getByText('Phân biệt thông tin và dữ liệu')).not.toBeNull()
    const second = screen.getByRole('link', { name: /Mạng máy tính/ })
    expect(second.getAttribute('href')).toBe('/bai/mang-may-tinh')
    expect(fetchLessonsMock).toHaveBeenCalledWith('tin-hoc-10')
  })

  it('đầu trang khóa ghi nhóm, trình độ và số bài', async () => {
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    await screen.findByRole('heading', { level: 1, name: 'Tin học 10' })
    const thongTin = within(screen.getByRole('list', { name: 'Thông tin khóa học' }))
    expect(thongTin.getByText('Khóa cho thiếu niên')).not.toBeNull()
    expect(thongTin.getByText('Cơ bản')).not.toBeNull()
    expect(thongTin.getByText('2 bài')).not.toBeNull()
    // Chưa nhập số giờ thì không ghi "0 giờ".
    expect(thongTin.queryByText('0 giờ')).toBeNull()
  })

  it('có hai tab: "Đề cương" mở sẵn, "Tổng quan" ghi mô tả và thông tin khóa', async () => {
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    await screen.findByRole('heading', { level: 1, name: 'Tin học 10' })
    expect(screen.getByRole('tab', { name: 'Đề cương' }).getAttribute('aria-selected')).toBe('true')
    fireEvent.click(screen.getByRole('tab', { name: 'Tổng quan' }))

    const vung = within(screen.getByRole('tabpanel'))
    expect(vung.getByText('Khóa học lớp 10')).not.toBeNull()
    expect(vung.getByText('Lĩnh vực').nextElementSibling?.textContent).toBe('Khóa cho thiếu niên')
    expect(vung.getByText('Trình độ').nextElementSibling?.textContent).toBe('Cơ bản')
    expect(vung.getByText('Số bài').nextElementSibling?.textContent).toBe('2 bài')
  })

  it('có đường dẫn Trang chủ › Tất cả khóa học › tên khóa, mục cuối là trang đang mở', async () => {
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    const duongDan = within(await screen.findByRole('navigation', { name: 'Đường dẫn' }))
    expect(duongDan.getByRole('link', { name: 'Trang chủ' }).getAttribute('href')).toBe('/')
    expect(duongDan.getByText('Tin học 10').getAttribute('aria-current')).toBe('page')
  })

  it('có liên kết quay về danh sách khóa', async () => {
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    // L5: nút quay lại dẫn tới danh sách khóa, không phải trang chủ.
    const back = await screen.findByRole('link', { name: /Tất cả khóa học/ })
    expect(back.getAttribute('href')).toBe('/danh-sach-khoa-hoc')
  })

  it('khóa chưa có bài đã đăng thì báo rõ', async () => {
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    expect(await screen.findByText('Khóa học này chưa có bài học nào.')).not.toBeNull()
  })

  it('khóa không tồn tại (404) thì báo không tìm thấy kèm liên kết về trang chủ', async () => {
    fetchLessonsMock.mockRejectedValue(new ApiError(404, 'Không tìm thấy khóa học'))

    renderCourse('/khoa-hoc/khong-co')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Không tìm thấy khóa học' }),
    ).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/')
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull()
  })

  it('lỗi khác thì báo lỗi chung và bấm Thử lại sẽ tải lại', async () => {
    fetchLessonsMock
      .mockRejectedValueOnce(new ApiError(502, 'Máy chủ trả mã lỗi 502'))
      .mockResolvedValueOnce([])

    renderCourse()

    expect(await screen.findByText('Không tải được khóa học.')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByText('Khóa học này chưa có bài học nào.')).not.toBeNull()
  })

  it('lỗi khi tải danh sách khóa cũng báo lỗi chung, không hiện trang trống', async () => {
    fetchCatalogMock.mockRejectedValue(new ApiError(0, 'Không kết nối được tới máy chủ'))
    fetchLessonsMock.mockResolvedValue([])

    renderCourse()

    expect(await screen.findByText('Không tải được khóa học.')).not.toBeNull()
  })
})

describe('CoursePage — ảnh bìa bài học', () => {
  const NGUOI_DUNG: AuthState = {
    status: 'authenticated',
    user: { displayName: 'Học sinh', email: 'hs@example.com', role: 'LEARNER' },
  }
  const BAI = [
    { id: 1, slug: 'a', title: 'Bài A', summary: null, coverImageUrl: '/api/images/5' },
    { id: 2, slug: 'b', title: 'Bài B', summary: null, coverImageUrl: null },
  ]

  it('người đã đăng nhập thấy ảnh bìa nhỏ ở bài có ảnh bìa, bài không có thì không có ảnh', async () => {
    fetchLessonsMock.mockResolvedValue(BAI)

    const { container } = renderCourse('/khoa-hoc/tin-hoc-10', NGUOI_DUNG)

    await screen.findByText('Bài A')
    // Chỉ xét ảnh trong đề cương (ảnh bìa khóa ở đầu trang là chuyện khác).
    expect(container.querySelectorAll('ol img')).toHaveLength(1)
    expect(container.querySelector('ol img')?.getAttribute('src')).toBe('/api/images/5')
    expect(container.querySelector('ol img')?.getAttribute('loading')).toBe('lazy')
  })

  it('khách chưa đăng nhập không thấy ảnh bìa (ảnh chỉ xem được khi đã đăng nhập)', async () => {
    fetchLessonsMock.mockResolvedValue(BAI)

    const { container } = renderCourse('/khoa-hoc/tin-hoc-10', ANONYMOUS)

    await screen.findByText('Bài A')
    expect(container.querySelector('ol img')).toBeNull()
  })
})
