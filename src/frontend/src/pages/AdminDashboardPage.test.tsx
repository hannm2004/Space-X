import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAdminDashboard, type AdminDashboard } from '../adminApi'
import { AuthProvider } from '../AuthContext'
import { fetchCurrentUser } from '../authApi'
import { ApiError } from '../client'
import AdminDashboardPage from './AdminDashboardPage'

vi.mock('../adminApi', () => ({ fetchAdminDashboard: vi.fn() }))
vi.mock('../authApi', () => ({
  fetchCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  changePassword: vi.fn(),
}))

const fetchAdminDashboardMock = vi.mocked(fetchAdminDashboard)
const fetchCurrentUserMock = vi.mocked(fetchCurrentUser)

const ADMIN_ME = { displayName: 'Quản trị viên', email: 'admin@example.com', role: 'ADMIN' as const }
const LEARNER_ME = { displayName: 'Học sinh', email: 'hs@example.com', role: 'LEARNER' as const }

const DASHBOARD: AdminDashboard = {
  users: { total: 12, newLast7Days: 3 },
  lessons: { total: 7, draft: 2, published: 5 },
  courses: [
    { courseId: 1, slug: 'tin-hoc-10', title: 'Tin học 10', draft: 1, published: 3 },
    { courseId: 2, slug: 'tin-hoc-11', title: 'Tin học 11', draft: 0, published: 0 },
  ],
  learning: { activeLearners: 4, completedLessons: 9 },
  sales: {
    revenueVnd: 1300000,
    revenueLast30DaysVnd: 800000,
    orders: { pending: 1, paid: 3, expired: 2, refunded: 4 },
    needsRefund: 1,
    activeEnrollments: 6,
    daily: [
      { date: '2026-11-28', revenueVnd: 0, orders: 0 },
      { date: '2026-11-29', revenueVnd: 800000, orders: 2 },
    ],
    topCourses: [{ courseId: 1, title: 'Excel thực hành', orders: 2, revenueVnd: 1000000 }],
    recentOrders: [
      {
        code: 'SXABCDEFGH',
        courseTitle: 'Excel thực hành',
        amountVnd: 500000,
        status: 'PAID',
        createdAt: '2026-11-29T01:00:00Z',
      },
    ],
  },
}

function LoginStub() {
  const state = useLocation().state as { from?: string } | null
  return <p>Trang đăng nhập, quay lại {state?.from}</p>
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/quan-tri']}>
      <AuthProvider>
        <Routes>
          <Route path="/quan-tri" element={<AdminDashboardPage />} />
          <Route path="/dang-nhap" element={<LoginStub />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchAdminDashboardMock.mockReset()
  fetchCurrentUserMock.mockReset()
  fetchCurrentUserMock.mockResolvedValue(ADMIN_ME)
  fetchAdminDashboardMock.mockResolvedValue(DASHBOARD)
})

describe('AdminDashboardPage — quyền truy cập', () => {
  it('chưa đăng nhập thì chuyển sang trang đăng nhập, nhớ để quay lại và không gọi API', async () => {
    fetchCurrentUserMock.mockResolvedValue(null)

    renderPage()

    expect(await screen.findByText('Trang đăng nhập, quay lại /quan-tri')).not.toBeNull()
    expect(fetchAdminDashboardMock).not.toHaveBeenCalled()
  })

  it('học sinh đăng nhập thì báo không có quyền và không gọi API', async () => {
    fetchCurrentUserMock.mockResolvedValue(LEARNER_ME)

    renderPage()

    expect((await screen.findByRole('alert')).textContent).toContain('không có quyền')
    expect(screen.queryByRole('heading', { level: 1, name: 'Tổng quan' })).toBeNull()
    expect(fetchAdminDashboardMock).not.toHaveBeenCalled()
  })

  it('máy chủ trả 403 thì hiện câu không có quyền thay vì nút Thử lại', async () => {
    fetchAdminDashboardMock.mockRejectedValue(new ApiError(403, 'Bạn không có quyền thực hiện thao tác này'))

    renderPage()

    expect((await screen.findByRole('alert')).textContent).toContain('không có quyền')
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull()
  })
})

describe('AdminDashboardPage — số liệu', () => {
  it('Admin thấy tiêu đề và các số tổng hợp về người dùng, bài học, học tập', async () => {
    renderPage()

    // Tiêu đề hiện ngay; số liệu chỉ có sau khi tải xong nên chờ vùng đầu tiên.
    const users = within(await screen.findByRole('region', { name: 'Người dùng' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Tổng quan' })).not.toBeNull()
    expect(users.getByText('12')).not.toBeNull()
    expect(users.getByText('3')).not.toBeNull()
    const lessons = within(screen.getByRole('region', { name: 'Bài học' }))
    expect(lessons.getByText('7')).not.toBeNull()
    expect(lessons.getByText('5')).not.toBeNull()
    expect(lessons.getByText('2')).not.toBeNull()
    const learning = within(screen.getByRole('region', { name: 'Học tập' }))
    expect(learning.getByText('4')).not.toBeNull()
    expect(learning.getByText('9')).not.toBeNull()
    // L4: người học gọi là "học viên" trong toàn bộ giao diện.
    expect(learning.getByText('Học viên đã bắt đầu học')).not.toBeNull()
  })

  it('mỗi khóa một dòng với số bài Đã đăng và Nháp, kể cả khóa chưa có bài', async () => {
    renderPage()

    const table = await screen.findByRole('table', { name: 'Số bài theo khóa' })
    const rows = within(table).getAllByRole('row')
    // dòng đầu là tiêu đề cột
    expect(within(rows[1]).getAllByRole('cell').map((c) => c.textContent)).toEqual(['Tin học 10', '3', '1'])
    expect(within(rows[2]).getAllByRole('cell').map((c) => c.textContent)).toEqual(['Tin học 11', '0', '0'])
  })

  it('chưa có khóa nào thì nói rõ thay vì hiện bảng rỗng', async () => {
    fetchAdminDashboardMock.mockResolvedValue({ ...DASHBOARD, courses: [] })

    renderPage()

    expect(await screen.findByText('Chưa có khóa học nào.')).not.toBeNull()
    expect(screen.queryByRole('table', { name: 'Số bài theo khóa' })).toBeNull()
  })

  // Các liên kết sang trang quản lý nằm ở thanh "Quản trị" chung của khu quản trị (App.test.tsx), không lặp ở đây.
  it('không lặp lại các liên kết quản lý (đã có ở thanh Quản trị chung)', async () => {
    renderPage()

    await screen.findByRole('region', { name: 'Người dùng' })
    expect(screen.queryByRole('link', { name: /Quản lý/ })).toBeNull()
  })

  it('tải lỗi thì hiện thông báo và nút Thử lại gọi lại API', async () => {
    fetchAdminDashboardMock.mockRejectedValueOnce(new Error('mạng lỗi'))

    renderPage()

    expect((await screen.findByRole('alert')).textContent).toContain('Không tải được số liệu')
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByRole('region', { name: 'Người dùng' })).not.toBeNull()
    expect(fetchAdminDashboardMock).toHaveBeenCalledTimes(2)
  })
})

describe('AdminDashboardPage — bán hàng', () => {
  it('hiện doanh thu, số đơn theo trạng thái và số quyền học đang mở', async () => {
    renderPage()

    const sales = within(await screen.findByRole('region', { name: 'Bán hàng' }))
    expect(sales.getByText('1.300.000 đ')).not.toBeNull()
    expect(sales.getByText('800.000 đ')).not.toBeNull()
    expect(sales.getByText('Đã thanh toán')).not.toBeNull()
    expect(sales.getByText('Chờ thanh toán')).not.toBeNull()
    expect(sales.getByText('Quyền học đang mở')).not.toBeNull()
  })

  it('đơn cần hoàn tiền có liên kết tới đúng bộ lọc', async () => {
    renderPage()

    const link = await screen.findByRole('link', { name: '1 đơn cần hoàn tiền' })
    expect(link.getAttribute('href')).toBe('/quan-tri/don-hang?canHoan=1')
  })

  it('biểu đồ doanh thu theo ngày có cột cho từng ngày và bảng số liệu đi kèm', async () => {
    renderPage()

    const chart = within(await screen.findByRole('figure', { name: 'Doanh thu 14 ngày gần nhất' }))
    expect(chart.getAllByTestId('revenue-bar')).toHaveLength(2)
    const table = within(chart.getByRole('table', { name: 'Doanh thu theo ngày' }))
    expect(table.getByRole('row', { name: /29\/11\/2026 2 800\.000 đ/ })).not.toBeNull()
  })

  it('liệt kê khóa bán chạy và đơn mới nhất', async () => {
    renderPage()

    const top = within(await screen.findByRole('table', { name: 'Khóa bán chạy' }))
    expect(top.getByRole('row', { name: /Excel thực hành 2 1\.000\.000 đ/ })).not.toBeNull()
    const recent = within(screen.getByRole('table', { name: 'Đơn mới nhất' }))
    expect(recent.getByText('SXABCDEFGH')).not.toBeNull()
  })

  it('chưa bán được gì thì nói rõ thay vì vẽ biểu đồ rỗng', async () => {
    fetchAdminDashboardMock.mockResolvedValue({
      ...DASHBOARD,
      sales: {
        ...DASHBOARD.sales,
        daily: [{ date: '2026-11-29', revenueVnd: 0, orders: 0 }],
        topCourses: [],
        recentOrders: [],
        needsRefund: 0,
      },
    })

    renderPage()

    expect(await screen.findByText('Chưa có doanh thu trong 14 ngày gần nhất.')).not.toBeNull()
    expect(screen.getByText('Chưa có đơn hàng nào.')).not.toBeNull()
    expect(screen.queryByRole('link', { name: /cần hoàn tiền/ })).toBeNull()
  })
})
