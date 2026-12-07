import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './client'
import {
  confirmOrder,
  createOrder,
  enrollFree,
  fetchAdminOrders,
  fetchMyCourses,
  fetchMyOrders,
  fetchOrder,
  fetchPaymentOptions,
  refundOrder,
  startVnPay,
} from './orderApi'

vi.mock('./client', async (original) => ({ ...(await original<typeof import('./client')>()), apiRequest: vi.fn() }))

const apiRequestMock = vi.mocked(apiRequest)

const CHUYEN_KHOAN = {
  bankName: 'NGAN HANG THU NGHIEM',
  accountNumber: '0000000000',
  accountName: 'TRUNG TAM TIN HOC SPACE-X',
  amountVnd: 1500000,
  content: 'SXABCDEFGH',
  qrPayload: '000201010212',
}
const DON = {
  code: 'SXABCDEFGH',
  status: 'PENDING_PAYMENT',
  amountVnd: 1500000,
  courseId: 7,
  courseSlug: 'excel-nang-cao',
  courseTitle: 'Excel nâng cao',
  createdAt: '2026-11-29T01:00:00Z',
  expiresAt: '2026-11-30T01:00:00Z',
  paidAt: null,
  transfer: CHUYEN_KHOAN,
}
const DON_QUAN_TRI = {
  id: 3,
  code: 'SXABCDEFGH',
  status: 'PAID',
  amountVnd: 1500000,
  courseId: 7,
  courseTitle: 'Excel nâng cao',
  userEmail: 'an@example.com',
  userDisplayName: 'Học sinh An',
  createdAt: '2026-11-29T01:00:00Z',
  expiresAt: '2026-11-30T01:00:00Z',
  paidAt: '2026-11-29T02:00:00Z',
  needsRefund: false,
}

beforeEach(() => {
  apiRequestMock.mockReset()
})

describe('ghi danh', () => {
  it('"Học miễn phí" gửi POST tới đúng khóa, slug được mã hóa', async () => {
    apiRequestMock.mockResolvedValue(undefined)

    await enrollFree('a/b?c')

    expect(apiRequestMock).toHaveBeenCalledWith('POST', '/api/courses/a%2Fb%3Fc/enroll')
  })

  it('khóa của tôi đọc đủ trường', async () => {
    const khoa = { courseId: 7, courseSlug: 'excel', courseTitle: 'Excel', accessType: 'PAID', source: 'ORDER' }
    apiRequestMock.mockResolvedValue([khoa])

    await expect(fetchMyCourses()).resolves.toEqual([khoa])

    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/me/courses')
  })

  it('từ chối loại khóa hoặc nguồn ghi danh lạ', async () => {
    const khoa = { courseId: 7, courseSlug: 'excel', courseTitle: 'Excel', accessType: 'PAID', source: 'ORDER' }
    for (const bad of [
      { ...khoa, accessType: 'GIFT' },
      { ...khoa, source: 'HACK' },
    ]) {
      apiRequestMock.mockResolvedValue([bad])

      await expect(fetchMyCourses()).rejects.toThrow()
    }
  })
})

describe('đơn hàng của người mua', () => {
  it('tạo đơn chỉ gửi mã khóa, không gửi giá', async () => {
    apiRequestMock.mockResolvedValue(DON)

    await expect(createOrder(7)).resolves.toEqual(DON)

    expect(apiRequestMock).toHaveBeenCalledWith('POST', '/api/orders', { courseId: 7 })
  })

  it('đơn đã trả không còn hướng dẫn chuyển khoản', async () => {
    apiRequestMock.mockResolvedValue({ ...DON, status: 'PAID', paidAt: '2026-11-29T02:00:00Z', transfer: null })

    const don = await fetchOrder('SXABCDEFGH')

    expect(don.transfer).toBeNull()
    expect(don.status).toBe('PAID')
    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/orders/SXABCDEFGH')
  })

  it('mã đơn trong địa chỉ trang được mã hóa', async () => {
    apiRequestMock.mockResolvedValue(DON)

    await fetchOrder('../admin')

    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/orders/..%2Fadmin')
  })

  it('danh sách đơn của tôi', async () => {
    apiRequestMock.mockResolvedValue([DON])

    await expect(fetchMyOrders()).resolves.toEqual([DON])

    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/orders')
  })

  it('từ chối trạng thái lạ, số tiền không phải số hoặc thiếu nội dung chuyển khoản', async () => {
    for (const bad of [
      { ...DON, status: 'DONE' },
      { ...DON, amountVnd: '1500000' },
      { ...DON, transfer: { ...CHUYEN_KHOAN, content: undefined } },
    ]) {
      apiRequestMock.mockResolvedValue(bad)

      await expect(fetchOrder('SXABCDEFGH')).rejects.toThrow()
    }
  })
})

describe('đơn hàng phía quản trị', () => {
  it('không lọc thì chỉ gửi số trang', async () => {
    apiRequestMock.mockResolvedValue({ items: [DON_QUAN_TRI], page: 0, size: 20, totalItems: 1 })

    await expect(fetchAdminOrders({}, 0)).resolves.toEqual({
      items: [DON_QUAN_TRI],
      page: 0,
      size: 20,
      totalItems: 1,
    })

    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/admin/orders?page=0&size=20')
  })

  it('gửi trạng thái, từ khóa đã mã hóa và lọc cần hoàn', async () => {
    apiRequestMock.mockResolvedValue({ items: [], page: 1, size: 20, totalItems: 0 })

    await fetchAdminOrders({ status: 'PENDING_PAYMENT', q: 'a&b', needsRefund: true }, 1)

    expect(apiRequestMock).toHaveBeenCalledWith(
      'GET',
      '/api/admin/orders?page=1&size=20&status=PENDING_PAYMENT&q=a%26b&needsRefund=true',
    )
  })

  it('xác nhận đơn chỉ gửi mã giao dịch', async () => {
    apiRequestMock.mockResolvedValue(DON_QUAN_TRI)

    await expect(confirmOrder(3, 'FT123')).resolves.toEqual(DON_QUAN_TRI)

    expect(apiRequestMock).toHaveBeenCalledWith('POST', '/api/admin/orders/3/confirm', { reference: 'FT123' })
  })
})

describe('refundOrder', () => {
  it('gửi mã giao dịch hoàn tiền, không gửi số tiền', async () => {
    apiRequestMock.mockResolvedValue({
      id: 3,
      code: 'SXABCDEFGH',
      status: 'REFUNDED',
      amountVnd: 1500000,
      courseId: 7,
      courseTitle: 'Excel',
      userEmail: 'an@example.com',
      userDisplayName: 'An',
      createdAt: '2026-11-29T01:00:00Z',
      expiresAt: '2026-11-30T01:00:00Z',
      paidAt: '2026-11-29T02:00:00Z',
      needsRefund: false,
    })

    await expect(refundOrder(3, 'HT123')).resolves.toMatchObject({ status: 'REFUNDED' })

    expect(apiRequestMock).toHaveBeenCalledWith('POST', '/api/admin/orders/3/refund', { reference: 'HT123' })
  })
})

describe('thanh toán qua VNPay', () => {
  beforeEach(() => apiRequestMock.mockReset())

  it('hỏi máy chủ xem cổng có bật không', async () => {
    apiRequestMock.mockResolvedValue({ vnpay: true })

    expect(await fetchPaymentOptions()).toEqual({ vnpay: true })
    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/payments/options')
  })

  it('xin đường dẫn trả tiền của đúng đơn', async () => {
    apiRequestMock.mockResolvedValue({ url: 'https://sandbox.vnpayment.vn/pay?x=1' })

    expect(await startVnPay('SXABCDEFGH')).toBe('https://sandbox.vnpayment.vn/pay?x=1')
    expect(apiRequestMock).toHaveBeenCalledWith('POST', '/api/orders/SXABCDEFGH/vnpay')
  })

  it('từ chối đường dẫn không phải https', async () => {
    apiRequestMock.mockResolvedValue({ url: 'javascript:alert(1)' })

    await expect(startVnPay('SXABCDEFGH')).rejects.toThrow()
  })
})
