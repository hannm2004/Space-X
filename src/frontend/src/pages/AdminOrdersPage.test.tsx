import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../client'
import { confirmOrder, fetchAdminOrders, refundOrder, type AdminOrder } from '../orderApi'
import { AuthContext, type AuthState } from '../useAuth'
import AdminOrdersPage from './AdminOrdersPage'

vi.mock('../orderApi', () => ({ fetchAdminOrders: vi.fn(), confirmOrder: vi.fn(), refundOrder: vi.fn() }))

const fetchMock = vi.mocked(fetchAdminOrders)
const confirmMock = vi.mocked(confirmOrder)
const refundMock = vi.mocked(refundOrder)

const QUAN_TRI: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Quản trị', email: 'qt@example.com', role: 'ADMIN' },
}

const DON: AdminOrder = {
  id: 3,
  code: 'SXABCDEFGH',
  status: 'PENDING_PAYMENT',
  amountVnd: 1500000,
  courseId: 7,
  courseTitle: 'Excel',
  userEmail: 'an@example.com',
  userDisplayName: 'Học sinh An',
  createdAt: '2026-11-29T01:00:00Z',
  expiresAt: '2026-11-30T01:00:00Z',
  paidAt: null,
  needsRefund: false,
}

function trang(items: AdminOrder[], totalItems = items.length, page = 0) {
  return { items, page, size: 20, totalItems }
}

function renderPage(path = '/quan-tri/don-hang', auth: AuthState = QUAN_TRI) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Routes>
          <Route path="/quan-tri/don-hang" element={<AdminOrdersPage />} />
          <Route path="*" element={<p>trang khác</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchMock.mockReset()
  confirmMock.mockReset()
  refundMock.mockReset()
  fetchMock.mockResolvedValue(trang([DON]))
})

describe('AdminOrdersPage — danh sách', () => {
  it('hiện mã đơn, người mua, khóa, số tiền và trạng thái bằng chữ', async () => {
    renderPage()

    const dong = within(await screen.findByRole('listitem'))
    expect(dong.getByText('SXABCDEFGH')).not.toBeNull()
    expect(dong.getByText(/an@example\.com/)).not.toBeNull()
    expect(dong.getByText('Excel')).not.toBeNull()
    expect(dong.getByText('1.500.000 đ')).not.toBeNull()
    expect(dong.getByText('Chờ thanh toán')).not.toBeNull()
    expect(fetchMock).toHaveBeenCalledWith({}, 0)
  })

  it('đọc bộ lọc từ địa chỉ trang', async () => {
    renderPage('/quan-tri/don-hang?trangThai=EXPIRED&q=an&canHoan=1&page=2')

    await screen.findByRole('listitem')
    expect(fetchMock).toHaveBeenCalledWith({ status: 'EXPIRED', q: 'an', needsRefund: true }, 2)
  })

  it('bỏ qua trạng thái lạ trong địa chỉ', async () => {
    renderPage('/quan-tri/don-hang?trangThai=HACK')

    await screen.findByRole('listitem')
    expect(fetchMock).toHaveBeenCalledWith({}, 0)
  })

  it('gửi form lọc thì tải theo bộ lọc mới', async () => {
    renderPage()
    await screen.findByRole('listitem')

    fireEvent.change(screen.getByLabelText('Trạng thái'), { target: { value: 'PAID' } })
    fireEvent.change(screen.getByLabelText('Mã đơn hoặc email'), { target: { value: ' SXAB ' } })
    fireEvent.click(screen.getByLabelText('Chỉ đơn cần hoàn tiền'))
    fireEvent.click(screen.getByRole('button', { name: 'Lọc' }))

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith({ status: 'PAID', q: 'SXAB', needsRefund: true }, 0),
    )
  })

  it('đơn cần hoàn tiền có nhãn', async () => {
    fetchMock.mockResolvedValue(trang([{ ...DON, status: 'PAID', needsRefund: true }]))

    renderPage()

    expect(await screen.findByText('Cần hoàn tiền')).not.toBeNull()
  })

  it('không có đơn nào khớp', async () => {
    fetchMock.mockResolvedValue(trang([]))

    renderPage()

    expect(await screen.findByText('Không có đơn hàng phù hợp.')).not.toBeNull()
  })

  it('học viên không thấy dữ liệu và không gọi API', async () => {
    renderPage('/quan-tri/don-hang', {
      status: 'authenticated',
      user: { displayName: 'HS', email: 'hs@example.com', role: 'LEARNER' },
    })

    expect(await screen.findByRole('alert')).not.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('AdminOrdersPage — xác nhận tiền', () => {
  it('phải nhập mã giao dịch rồi mới xác nhận; thành công thì dòng đổi sang đã thanh toán', async () => {
    confirmMock.mockResolvedValue({ ...DON, status: 'PAID', paidAt: '2026-11-29T02:00:00Z' })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận tiền đơn SXABCDEFGH' }))
    expect(confirmMock).not.toHaveBeenCalled()
    const nut = screen.getByRole('button', { name: 'Đã nhận đủ tiền' }) as HTMLButtonElement
    expect(nut.disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Mã giao dịch trên sao kê'), { target: { value: ' FT123 ' } })
    fireEvent.click(nut)

    expect(await screen.findByText('Đã thanh toán', { selector: 'span' })).not.toBeNull()
    expect(confirmMock).toHaveBeenCalledWith(3, 'FT123')
    expect(screen.queryByLabelText('Mã giao dịch trên sao kê')).toBeNull()
    expect(screen.queryByRole('button', { name: /Xác nhận tiền đơn/ })).toBeNull()
  })

  it('đơn đã hết hạn vẫn xác nhận được vì tiền về muộn vẫn cấp quyền', async () => {
    fetchMock.mockResolvedValue(trang([{ ...DON, status: 'EXPIRED' }]))

    renderPage()

    expect(await screen.findByRole('button', { name: 'Xác nhận tiền đơn SXABCDEFGH' })).not.toBeNull()
  })

  it('đơn đã trả hoặc đã hoàn không có nút xác nhận', async () => {
    fetchMock.mockResolvedValue(
      trang([
        { ...DON, status: 'PAID' },
        { ...DON, id: 4, code: 'SXBBBBBBBB', status: 'REFUNDED' },
      ]),
    )

    renderPage()

    await screen.findAllByRole('listitem')
    expect(screen.queryByRole('button', { name: /Xác nhận tiền đơn/ })).toBeNull()
  })

  it('mã giao dịch trùng thì hiện lý do, giữ ô nhập', async () => {
    confirmMock.mockRejectedValue(new ApiError(409, 'x', { detail: 'Mã giao dịch này đã được ghi nhận' }))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận tiền đơn SXABCDEFGH' }))
    fireEvent.change(screen.getByLabelText('Mã giao dịch trên sao kê'), { target: { value: 'FT123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đã nhận đủ tiền' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Mã giao dịch này đã được ghi nhận')
    expect(screen.getByLabelText('Mã giao dịch trên sao kê')).not.toBeNull()
  })

  it('bấm Hủy thì đóng ô nhập, không gọi API', async () => {
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Xác nhận tiền đơn SXABCDEFGH' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }))

    expect(screen.queryByLabelText('Mã giao dịch trên sao kê')).toBeNull()
    expect(confirmMock).not.toHaveBeenCalled()
  })
})

describe('AdminOrdersPage — hoàn tiền', () => {
  const DA_TRA: AdminOrder = { ...DON, status: 'PAID', paidAt: '2026-11-29T02:00:00Z' }

  it('chỉ đơn đã thanh toán có nút hoàn tiền', async () => {
    renderPage()

    const dong = within(await screen.findByRole('listitem'))
    expect(dong.queryByRole('button', { name: /Hoàn tiền/ })).toBeNull()
  })

  // L1: hoàn đơn này có thể làm đơn khác hết "cần hoàn". Còn nhãn cũ trên màn hình thì Admin dễ hoàn thêm lần nữa.
  it('hoàn xong thì tải lại danh sách nên nhãn "Cần hoàn tiền" của đơn khác không còn cũ', async () => {
    const thua: AdminOrder = { ...DA_TRA, id: 4, code: 'SXTHUATHUA', needsRefund: true }
    fetchMock
      .mockResolvedValueOnce(trang([thua, DA_TRA]))
      .mockResolvedValue(trang([{ ...thua, needsRefund: false }, { ...DA_TRA, status: 'REFUNDED' }]))
    refundMock.mockResolvedValue({ ...DA_TRA, status: 'REFUNDED' })
    renderPage()
    expect(await screen.findByText('Cần hoàn tiền')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Hoàn tiền đơn SXABCDEFGH' }))
    fireEvent.change(screen.getByLabelText('Mã giao dịch hoàn tiền'), { target: { value: 'HT1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Đã trả lại tiền' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    const dong = await screen.findAllByRole('listitem')
    expect(within(dong[1]).getByText('Đã hoàn tiền')).not.toBeNull()
    expect(screen.queryByText('Cần hoàn tiền')).toBeNull()
  })

  it('phải nhập mã giao dịch hoàn tiền rồi mới gửi; xong thì đơn đổi trạng thái', async () => {
    fetchMock.mockResolvedValueOnce(trang([DA_TRA])).mockResolvedValue(trang([{ ...DA_TRA, status: 'REFUNDED' }]))
    refundMock.mockResolvedValue({ ...DA_TRA, status: 'REFUNDED' })
    renderPage()
    const dong = within(await screen.findByRole('listitem'))

    fireEvent.click(dong.getByRole('button', { name: 'Hoàn tiền đơn SXABCDEFGH' }))
    expect(dong.getByText(/Quyền học khóa này sẽ bị thu hồi/)).not.toBeNull()
    const gui = dong.getByRole('button', { name: 'Đã trả lại tiền' })
    expect((gui as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(dong.getByLabelText('Mã giao dịch hoàn tiền'), { target: { value: ' HT1 ' } })
    fireEvent.click(gui)

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    const sau = within(await screen.findByRole('listitem'))
    expect(sau.getByText('Đã hoàn tiền')).not.toBeNull()
    expect(refundMock).toHaveBeenCalledWith(3, 'HT1')
    expect(sau.queryByRole('button', { name: /Hoàn tiền đơn/ })).toBeNull()
  })

  it('lỗi hoàn tiền hiện lý do và đơn giữ nguyên', async () => {
    fetchMock.mockResolvedValue(trang([DA_TRA]))
    refundMock.mockRejectedValue(new ApiError(409, 'Chỉ hoàn tiền được đơn đã thanh toán', { detail: 'Chỉ hoàn tiền được đơn đã thanh toán' }))
    renderPage()
    const dong = within(await screen.findByRole('listitem'))

    fireEvent.click(dong.getByRole('button', { name: 'Hoàn tiền đơn SXABCDEFGH' }))
    fireEvent.change(dong.getByLabelText('Mã giao dịch hoàn tiền'), { target: { value: 'HT1' } })
    fireEvent.click(dong.getByRole('button', { name: 'Đã trả lại tiền' }))

    expect(await dong.findByText('Chỉ hoàn tiền được đơn đã thanh toán')).not.toBeNull()
    expect(dong.getByText('Đã thanh toán')).not.toBeNull()
  })
})
