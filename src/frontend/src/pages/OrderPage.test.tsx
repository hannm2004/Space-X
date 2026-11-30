import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../client'
import { fetchMyOrders, fetchOrder, type Order } from '../orderApi'
import { AuthContext, type AuthState } from '../useAuth'
import MyOrdersPage from './MyOrdersPage'
import OrderPage from './OrderPage'

vi.mock('../orderApi', () => ({ fetchOrder: vi.fn(), fetchMyOrders: vi.fn() }))

const fetchOrderMock = vi.mocked(fetchOrder)
const fetchMyOrdersMock = vi.mocked(fetchMyOrders)

const HOC_SINH: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Học sinh', email: 'hs@example.com', role: 'LEARNER' },
}

const CHO_TRA: Order = {
  code: 'SXABCDEFGH',
  status: 'PENDING_PAYMENT',
  amountVnd: 1500000,
  courseId: 7,
  courseSlug: 'excel',
  courseTitle: 'Excel',
  createdAt: '2026-11-29T01:00:00Z',
  expiresAt: '2026-11-30T01:00:00Z',
  paidAt: null,
  transfer: {
    bankName: 'NGAN HANG THU NGHIEM',
    accountNumber: '0000000000',
    accountName: 'TRUNG TAM TIN HOC SPACE-X',
    amountVnd: 1500000,
    content: 'SXABCDEFGH',
    qrPayload: '000201010212',
  },
}

function ViTri() {
  const location = useLocation()
  return <p data-testid="vi-tri">{`${location.pathname} ${JSON.stringify(location.state)}`}</p>
}

function renderAt(path: string, auth: AuthState = HOC_SINH) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Routes>
          <Route path="/don-hang" element={<MyOrdersPage />} />
          <Route path="/don-hang/:orderCode" element={<OrderPage />} />
          <Route path="*" element={<ViTri />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchOrderMock.mockReset()
  fetchMyOrdersMock.mockReset()
})

describe('OrderPage — đơn đang chờ', () => {
  beforeEach(() => {
    fetchOrderMock.mockResolvedValue(CHO_TRA)
  })

  it('hiện đủ thông tin chuyển khoản và mã QR', async () => {
    renderAt('/don-hang/SXABCDEFGH')

    expect(await screen.findByRole('heading', { level: 1, name: 'Thanh toán đơn SXABCDEFGH' })).not.toBeNull()
    expect(screen.getByText('NGAN HANG THU NGHIEM')).not.toBeNull()
    expect(screen.getByText('0000000000')).not.toBeNull()
    expect(screen.getByText('TRUNG TAM TIN HOC SPACE-X')).not.toBeNull()
    expect(screen.getByText('1.500.000 đ')).not.toBeNull()
    expect(screen.getByText('SXABCDEFGH', { selector: 'dd' })).not.toBeNull()
    expect(screen.getByRole('img', { name: 'Mã QR chuyển khoản' })).not.toBeNull()
    expect(fetchOrderMock).toHaveBeenCalledWith('SXABCDEFGH')
  })

  it('ghi rõ môi trường thử nghiệm và không có ô nhập số thẻ', async () => {
    const { container } = renderAt('/don-hang/SXABCDEFGH')

    expect(
      await screen.findByText('Đồ án sinh viên, môi trường thử nghiệm, không thu tiền thật.'),
    ).not.toBeNull()
    expect(screen.getByText(/Đừng chuyển tiền thật/)).not.toBeNull()
    expect(container.querySelector('input')).toBeNull()
  })

  it('"Kiểm tra lại trạng thái" tải lại đơn và thấy đã thanh toán', async () => {
    fetchOrderMock
      .mockResolvedValueOnce(CHO_TRA)
      .mockResolvedValue({ ...CHO_TRA, status: 'PAID', paidAt: '2026-11-29T02:00:00Z', transfer: null })

    renderAt('/don-hang/SXABCDEFGH')
    fireEvent.click(await screen.findByRole('button', { name: 'Kiểm tra lại trạng thái' }))

    expect((await screen.findByRole('status')).textContent).toContain('Đã thanh toán')
    expect(screen.getByRole('link', { name: 'Vào học' }).getAttribute('href')).toBe('/khoa-hoc/excel')
    expect(screen.queryByRole('img', { name: 'Mã QR chuyển khoản' })).toBeNull()
  })
})

describe('OrderPage — trạng thái khác và quyền', () => {
  it('đơn hết hạn không còn hướng dẫn chuyển khoản, có đường quay lại khóa', async () => {
    fetchOrderMock.mockResolvedValue({ ...CHO_TRA, status: 'EXPIRED', transfer: null })

    renderAt('/don-hang/SXABCDEFGH')

    expect((await screen.findByRole('status')).textContent).toContain('Đơn đã hết hạn')
    expect(screen.getByRole('link', { name: 'Tạo đơn mới ở trang khóa' }).getAttribute('href')).toBe(
      '/khoa-hoc/excel',
    )
    expect(screen.queryByText('0000000000')).toBeNull()
  })

  it('đơn đã hoàn tiền', async () => {
    fetchOrderMock.mockResolvedValue({ ...CHO_TRA, status: 'REFUNDED', transfer: null })

    renderAt('/don-hang/SXABCDEFGH')

    expect((await screen.findByRole('status')).textContent).toContain('Đã hoàn tiền')
    expect(screen.queryByRole('link', { name: 'Vào học' })).toBeNull()
  })

  it('đơn không có (hoặc của người khác) thì báo không tìm thấy', async () => {
    fetchOrderMock.mockRejectedValue(new ApiError(404, 'x'))

    renderAt('/don-hang/SXKHACKHAC')

    expect(await screen.findByRole('heading', { level: 1, name: 'Không tìm thấy đơn hàng' })).not.toBeNull()
  })

  it('khách được chuyển sang đăng nhập rồi quay lại đúng đơn, không gọi API', async () => {
    renderAt('/don-hang/SXABCDEFGH', { status: 'anonymous' })

    expect((await screen.findByTestId('vi-tri')).textContent).toBe(
      '/dang-nhap {"from":"/don-hang/SXABCDEFGH"}',
    )
    expect(fetchOrderMock).not.toHaveBeenCalled()
  })
})

describe('MyOrdersPage', () => {
  it('liệt kê đơn kèm trạng thái bằng chữ và liên kết tới từng đơn', async () => {
    fetchMyOrdersMock.mockResolvedValue([
      CHO_TRA,
      { ...CHO_TRA, code: 'SXZZZZZZZZ', status: 'PAID', courseTitle: 'Word', transfer: null },
    ])

    renderAt('/don-hang')

    expect((await screen.findByRole('link', { name: /SXABCDEFGH/ })).getAttribute('href')).toBe(
      '/don-hang/SXABCDEFGH',
    )
    expect(screen.getByText('Chờ thanh toán')).not.toBeNull()
    expect(screen.getByText('Đã thanh toán')).not.toBeNull()
    expect(screen.getByText('Word')).not.toBeNull()
  })

  it('chưa có đơn nào', async () => {
    fetchMyOrdersMock.mockResolvedValue([])

    renderAt('/don-hang')

    expect(await screen.findByText('Bạn chưa có đơn hàng nào.')).not.toBeNull()
  })

  it('khách được chuyển sang đăng nhập, không gọi API', async () => {
    renderAt('/don-hang', { status: 'anonymous' })

    expect((await screen.findByTestId('vi-tri')).textContent).toContain('/dang-nhap')
    expect(fetchMyOrdersMock).not.toHaveBeenCalled()
  })
})
