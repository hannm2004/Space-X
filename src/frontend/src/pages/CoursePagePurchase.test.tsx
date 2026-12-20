import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { ApiError } from '../client'
import { fetchLessons, fetchProgress } from '../learningApi'
import { createOrder, enrollFree, fetchMyCourses, type Order } from '../orderApi'
import { AuthContext, type AuthState } from '../useAuth'
import CoursePage from './CoursePage'

vi.mock('../catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))
vi.mock('../learningApi', () => ({ fetchLessons: vi.fn(), fetchProgress: vi.fn(), restartCourse: vi.fn() }))
vi.mock('../orderApi', () => ({ createOrder: vi.fn(), enrollFree: vi.fn(), fetchMyCourses: vi.fn() }))

const fetchCatalogMock = vi.mocked(fetchCatalog)
const fetchMyCoursesMock = vi.mocked(fetchMyCourses)
const createOrderMock = vi.mocked(createOrder)
const enrollFreeMock = vi.mocked(enrollFree)

const ANONYMOUS: AuthState = { status: 'anonymous' }
const HOC_SINH: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Học sinh', email: 'hs@example.com', role: 'LEARNER' },
}
const QUAN_TRI: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Quản trị', email: 'qt@example.com', role: 'ADMIN' },
}

function khoa(accessType: 'FREE' | 'PAID', tuitionVnd: number): CatalogCourse {
  return {
    id: 7,
    slug: 'excel',
    title: 'Excel',
    description: null,
    coverImageUrl: null,
    lessonCount: 1,
    category: { id: 1, slug: 'van-phong', name: 'Tin học văn phòng' },
    level: 'BASIC',
    totalHours: 0,
    tuitionVnd,
    accessType,
  }
}

const GHI_DANH = { courseId: 7, courseSlug: 'excel', courseTitle: 'Excel', accessType: 'PAID' as const, source: 'ORDER' as const }

function ViTri() {
  const location = useLocation()
  return <p data-testid="vi-tri">{`${location.pathname} ${JSON.stringify(location.state)}`}</p>
}

function renderCourse(auth: AuthState) {
  return render(
    <MemoryRouter initialEntries={['/khoa-hoc/excel']}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Routes>
          <Route path="/khoa-hoc/:courseSlug" element={<CoursePage />} />
          <Route path="*" element={<ViTri />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

async function khung() {
  return within(await screen.findByRole('region', { name: 'Ghi danh khóa học' }))
}

beforeEach(() => {
  fetchCatalogMock.mockReset()
  fetchMyCoursesMock.mockReset()
  createOrderMock.mockReset()
  enrollFreeMock.mockReset()
  vi.mocked(fetchLessons).mockResolvedValue([{ id: 1, slug: 'bai-1', title: 'Bài 1', summary: null }])
  vi.mocked(fetchProgress).mockResolvedValue([])
  fetchMyCoursesMock.mockResolvedValue([])
})

describe('CoursePage — khách', () => {
  it('khóa trả phí: thấy giá, mời đăng nhập để mua và đăng ký nhanh bằng Google, không gọi API ghi danh', async () => {
    fetchCatalogMock.mockResolvedValue([khoa('PAID', 1500000)])

    renderCourse(ANONYMOUS)
    const vung = await khung()

    expect(vung.getByText('1.500.000 đ')).not.toBeNull()
    expect(vung.getByRole('link', { name: 'Đăng ký nhanh bằng Google' }).getAttribute('href')).toBe(
      '/oauth2/authorization/google',
    )
    expect(fetchMyCoursesMock).not.toHaveBeenCalled()
    fireEvent.click(vung.getByRole('link', { name: 'Đăng nhập để mua' }))
    expect(screen.getByTestId('vi-tri').textContent).toBe('/dang-nhap {"from":"/khoa-hoc/excel"}')
  })

  it('khóa miễn phí: ghi "Miễn phí" dù có học phí cũ, mời đăng nhập để học', async () => {
    fetchCatalogMock.mockResolvedValue([khoa('FREE', 900000)])

    renderCourse(ANONYMOUS)
    const vung = await khung()

    expect(vung.getByText('Miễn phí')).not.toBeNull()
    expect(vung.queryByText('900.000 đ')).toBeNull()
    expect(vung.getByRole('link', { name: 'Đăng nhập để học miễn phí' }).getAttribute('href')).toBe('/dang-nhap')
  })

  it('khóa trả phí chưa có học phí thì báo chưa mở bán, không có nút mua', async () => {
    fetchCatalogMock.mockResolvedValue([khoa('PAID', 0)])

    renderCourse(ANONYMOUS)
    const vung = await khung()

    expect(vung.getByText('Khóa học chưa mở bán.')).not.toBeNull()
    expect(vung.queryByRole('link', { name: /Đăng nhập/ })).toBeNull()
  })
})

describe('CoursePage — học viên mua khóa', () => {
  beforeEach(() => {
    fetchCatalogMock.mockResolvedValue([khoa('PAID', 1500000)])
  })

  it('bấm "Mua khóa học" tạo đơn theo mã khóa rồi sang trang thanh toán của đơn', async () => {
    createOrderMock.mockResolvedValue({ code: 'SXABCDEFGH' } as Order)

    renderCourse(HOC_SINH)
    const vung = await khung()
    fireEvent.click(await vung.findByRole('button', { name: 'Mua khóa học' }))

    expect((await screen.findByTestId('vi-tri')).textContent).toContain('/don-hang/SXABCDEFGH')
    expect(createOrderMock).toHaveBeenCalledWith(7)
    expect(createOrderMock).toHaveBeenCalledTimes(1)
  })

  it('nói rõ không thu tiền thật và nội dung bài mở sau khi mua', async () => {
    renderCourse(HOC_SINH)
    const vung = await khung()

    expect(await vung.findByText(/không thu tiền thật/)).not.toBeNull()
    expect(screen.getByText('Nội dung bài mở sau khi bạn mua khóa.')).not.toBeNull()
  })

  it('máy chủ từ chối thì hiện lý do và cho bấm lại', async () => {
    createOrderMock.mockRejectedValue(new ApiError(409, 'x', { detail: 'Bạn đã có quyền học khóa này' }))

    renderCourse(HOC_SINH)
    const vung = await khung()
    const nut = await vung.findByRole('button', { name: 'Mua khóa học' })
    fireEvent.click(nut)

    expect((await vung.findByRole('alert')).textContent).toContain('Bạn đã có quyền học khóa này')
    expect((nut as HTMLButtonElement).disabled).toBe(false)
  })

  it('đã ghi danh thì không còn nút mua, có liên kết tới Khóa học của tôi', async () => {
    fetchMyCoursesMock.mockResolvedValue([GHI_DANH])

    renderCourse(HOC_SINH)
    const vung = await khung()

    expect((await vung.findByRole('link', { name: 'Khóa học của tôi' })).getAttribute('href')).toBe(
      '/khoa-hoc-cua-toi',
    )
    expect(vung.queryByRole('button', { name: 'Mua khóa học' })).toBeNull()
    expect(screen.queryByText('Nội dung bài mở sau khi bạn mua khóa.')).toBeNull()
  })

  it('không kiểm tra được ghi danh thì không mời mua, cho thử lại', async () => {
    fetchMyCoursesMock.mockRejectedValueOnce(new ApiError(502, 'x')).mockResolvedValueOnce([])

    renderCourse(HOC_SINH)
    const vung = await khung()

    expect(await vung.findByText('Không kiểm tra được ghi danh của bạn.')).not.toBeNull()
    expect(vung.queryByRole('button', { name: 'Mua khóa học' })).toBeNull()
    fireEvent.click(vung.getByRole('button', { name: 'Thử lại' }))
    expect(await vung.findByRole('button', { name: 'Mua khóa học' })).not.toBeNull()
  })

  it('Admin đọc được bài nên không thấy dòng "mở sau khi mua"', async () => {
    renderCourse(QUAN_TRI)
    const vung = await khung()

    await vung.findByRole('button', { name: 'Mua khóa học' })
    expect(screen.queryByText('Nội dung bài mở sau khi bạn mua khóa.')).toBeNull()
  })
})

describe('CoursePage — "Học miễn phí"', () => {
  beforeEach(() => {
    fetchCatalogMock.mockResolvedValue([khoa('FREE', 0)])
  })

  it('bấm nút thì ghi danh rồi hiện là đã có trong Khóa học của tôi', async () => {
    enrollFreeMock.mockResolvedValue(undefined)
    fetchMyCoursesMock.mockResolvedValueOnce([]).mockResolvedValue([{ ...GHI_DANH, accessType: 'FREE', source: 'FREE' }])

    renderCourse(HOC_SINH)
    const vung = await khung()
    fireEvent.click(await vung.findByRole('button', { name: 'Học miễn phí' }))

    expect(await screen.findByRole('link', { name: 'Khóa học của tôi' })).not.toBeNull()
    expect(enrollFreeMock).toHaveBeenCalledWith('excel')
    expect(screen.queryByRole('button', { name: 'Học miễn phí' })).toBeNull()
  })

  it('ghi danh lỗi thì báo lỗi, nút vẫn còn', async () => {
    enrollFreeMock.mockRejectedValue(new ApiError(0, 'x'))

    renderCourse(HOC_SINH)
    const vung = await khung()
    fireEvent.click(await vung.findByRole('button', { name: 'Học miễn phí' }))

    expect(await vung.findByRole('alert')).not.toBeNull()
    expect(vung.getByRole('button', { name: 'Học miễn phí' })).not.toBeNull()
  })
})

// Khóa ARCHIVED không có trong danh mục công khai; người đã ghi danh vẫn vào học được (T1).
describe('CoursePage — khóa đã ngừng bán', () => {
  it('hiện tên khóa lấy từ ghi danh, báo đã ngừng bán, vẫn mở được bài và không mời mua', async () => {
    fetchCatalogMock.mockResolvedValue([])
    fetchMyCoursesMock.mockResolvedValue([GHI_DANH])

    renderCourse(HOC_SINH)

    expect(await screen.findByRole('heading', { level: 1, name: 'Excel' })).not.toBeNull()
    expect(screen.getByText(/đã ngừng bán/)).not.toBeNull()
    expect(screen.getByRole('link', { name: /Bài 1/ }).getAttribute('href')).toBe('/bai/bai-1')
    expect(screen.queryByRole('region', { name: 'Ghi danh khóa học' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Mua khóa học' })).toBeNull()
  })

  it('khóa đang bán thì không có dòng báo ngừng bán', async () => {
    fetchCatalogMock.mockResolvedValue([khoa('PAID', 1500000)])

    renderCourse(HOC_SINH)
    await khung()

    expect(screen.queryByText(/đã ngừng bán/)).toBeNull()
  })
})

describe('CoursePage — giỏ hàng', () => {
  beforeEach(() => {
    localStorage.clear()
    fetchCatalogMock.mockResolvedValue([khoa('PAID', 1500000)])
  })

  it('khách thêm khóa trả phí vào giỏ không cần đăng nhập, rồi thấy liên kết tới giỏ', async () => {
    renderCourse(ANONYMOUS)
    const vung = await khung()

    fireEvent.click(vung.getByRole('button', { name: 'Thêm vào giỏ' }))

    // Chờ chứ không kiểm ngay: bấm trước khi React kịp đăng ký theo dõi giỏ thì màn hình cập nhật trễ một nhịp.
    expect((await vung.findByRole('link', { name: 'Đã có trong giỏ hàng' })).getAttribute('href')).toBe('/gio-hang')
    expect(vung.queryByRole('button', { name: 'Thêm vào giỏ' })).toBeNull()
    expect(localStorage.getItem('spacex-cart')).toBe('[7]')
  })

  it('học viên chưa mua có cả "Mua khóa học" và "Thêm vào giỏ"; đã ghi danh thì không có giỏ', async () => {
    const first = renderCourse(HOC_SINH)
    const vung = await khung()
    expect(await vung.findByRole('button', { name: 'Mua khóa học' })).not.toBeNull()
    expect(vung.getByRole('button', { name: 'Thêm vào giỏ' })).not.toBeNull()
    first.unmount()

    fetchMyCoursesMock.mockResolvedValue([GHI_DANH])
    renderCourse(HOC_SINH)
    const sau = await khung()
    await sau.findByRole('link', { name: 'Khóa học của tôi' })
    expect(sau.queryByRole('button', { name: 'Thêm vào giỏ' })).toBeNull()
  })

  it('khóa miễn phí và khóa chưa mở bán không thêm vào giỏ được', async () => {
    for (const mon of [khoa('FREE', 0), khoa('PAID', 0)]) {
      fetchCatalogMock.mockResolvedValue([mon])
      const view = renderCourse(ANONYMOUS)
      expect((await khung()).queryByRole('button', { name: 'Thêm vào giỏ' })).toBeNull()
      view.unmount()
    }
  })
})

describe('CoursePage — quyền lợi trong khung ghi danh', () => {
  it('nói rõ người học nhận được gì, số bài lấy từ danh mục', async () => {
    fetchCatalogMock.mockResolvedValue([{ ...khoa('PAID', 299000), lessonCount: 3 }])

    renderCourse(ANONYMOUS)

    const quyenLoi = (await khung()).getByRole('list', { name: 'Bạn nhận được' })
    expect(within(quyenLoi).getByText('3 bài học đọc trực tuyến')).not.toBeNull()
    expect(within(quyenLoi).getAllByRole('listitem')).toHaveLength(3)
  })

  it('khóa chưa có bài thì không hứa số bài', async () => {
    fetchCatalogMock.mockResolvedValue([{ ...khoa('FREE', 0), lessonCount: 0 }])

    renderCourse(ANONYMOUS)

    const quyenLoi = (await khung()).getByRole('list', { name: 'Bạn nhận được' })
    expect(within(quyenLoi).queryByText(/bài học đọc trực tuyến/)).toBeNull()
  })
})
