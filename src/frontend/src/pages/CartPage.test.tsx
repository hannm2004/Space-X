import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { ApiError } from '../client'
import { createOrder, fetchMyCourses, type Order } from '../orderApi'
import { AuthContext, type AuthState } from '../useAuth'
import CartPage from './CartPage'

vi.mock('../catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))
vi.mock('../orderApi', () => ({ createOrder: vi.fn(), fetchMyCourses: vi.fn() }))

const catalogMock = vi.mocked(fetchCatalog)
const createMock = vi.mocked(createOrder)
const mineMock = vi.mocked(fetchMyCourses)

const KHACH: AuthState = { status: 'anonymous' }
const AN: AuthState = { status: 'authenticated', user: { displayName: 'An', email: 'an@example.com', role: 'LEARNER' } }

function khoa(id: number, title: string, tuitionVnd: number, accessType: 'FREE' | 'PAID' = 'PAID'): CatalogCourse {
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
    tuitionVnd,
    accessType,
  }
}

const KHOA = [khoa(1, 'Excel', 350000), khoa(2, 'Python', 900000), khoa(3, 'Tin học 6', 0, 'FREE')]

function ViTri() {
  const location = useLocation()
  return <p data-testid="vi-tri">{`${location.pathname} ${JSON.stringify(location.state)}`}</p>
}

function renderCart(auth: AuthState) {
  return render(
    <MemoryRouter initialEntries={['/gio-hang']}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Routes>
          <Route path="/gio-hang" element={<CartPage />} />
          <Route path="*" element={<ViTri />} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function boVaoGio(...ids: number[]) {
  localStorage.setItem('spacex-cart', JSON.stringify(ids))
}

beforeEach(() => {
  localStorage.clear()
  catalogMock.mockReset()
  createMock.mockReset()
  mineMock.mockReset()
  catalogMock.mockResolvedValue(KHOA)
  mineMock.mockResolvedValue([])
})

describe('CartPage', () => {
  it('giỏ trống thì mời xem khóa học', async () => {
    renderCart(KHACH)

    expect(await screen.findByText('Giỏ hàng đang trống.')).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Xem khóa học' }).getAttribute('href')).toBe('/danh-sach-khoa-hoc')
  })

  it('liệt kê khóa với giá lấy từ máy chủ và tổng cộng', async () => {
    boVaoGio(1, 2)

    renderCart(KHACH)

    const [excel, python] = await screen.findAllByRole('listitem')
    expect(within(excel).getByRole('link', { name: 'Excel' }).getAttribute('href')).toBe('/khoa-hoc/k1')
    expect(within(excel).getByText('350.000 đ')).not.toBeNull()
    expect(within(python).getByText('900.000 đ')).not.toBeNull()
    expect(screen.getByTestId('tong-cong').textContent).toContain('1.250.000 đ')
  })

  it('bỏ một khóa khỏi giỏ', async () => {
    boVaoGio(1, 2)
    renderCart(KHACH)

    fireEvent.click(await screen.findByRole('button', { name: 'Bỏ Excel khỏi giỏ' }))

    expect(screen.queryByRole('link', { name: 'Excel' })).toBeNull()
    expect(screen.getByTestId('tong-cong').textContent).toContain('900.000 đ')
    expect(localStorage.getItem('spacex-cart')).toBe('[2]')
  })

  it('khóa không còn bán, khóa miễn phí và khóa đã có quyền học không tính tiền, không đặt mua', async () => {
    boVaoGio(1, 3, 99, 2)
    mineMock.mockResolvedValue([
      { courseId: 2, courseSlug: 'k2', courseTitle: 'Python', accessType: 'PAID', source: 'ORDER' },
    ])
    createMock.mockResolvedValue({ code: 'SXAAAAAAAA' } as Order)

    renderCart(AN)

    expect(await screen.findByText('Bạn đã có quyền học khóa này.')).not.toBeNull()
    expect(screen.getByText('Khóa miễn phí, không cần mua.')).not.toBeNull()
    expect(screen.getByText('Khóa này không còn bán.')).not.toBeNull()
    expect(screen.getByTestId('tong-cong').textContent).toContain('350.000 đ')

    fireEvent.click(screen.getByRole('button', { name: 'Đặt mua 1 khóa' }))

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1))
    expect(createMock).toHaveBeenCalledWith(1)
  })

  it('khách được mời đăng nhập để đặt mua rồi quay lại giỏ', async () => {
    boVaoGio(1)
    renderCart(KHACH)

    fireEvent.click(await screen.findByRole('link', { name: 'Đăng nhập để đặt mua' }))

    expect(screen.getByTestId('vi-tri').textContent).toBe('/dang-nhap {"from":"/gio-hang"}')
    expect(createMock).not.toHaveBeenCalled()
  })

  it('đặt một khóa thì sang thẳng trang đơn đó và giỏ được làm trống', async () => {
    boVaoGio(1)
    createMock.mockResolvedValue({ code: 'SXAAAAAAAA' } as Order)
    renderCart(AN)

    fireEvent.click(await screen.findByRole('button', { name: 'Đặt mua 1 khóa' }))

    expect((await screen.findByTestId('vi-tri')).textContent).toContain('/don-hang/SXAAAAAAAA')
    expect(localStorage.getItem('spacex-cart')).toBe('[]')
  })

  it('đặt nhiều khóa thì tạo từng đơn và sang danh sách đơn', async () => {
    boVaoGio(1, 2)
    createMock.mockResolvedValueOnce({ code: 'SXA' } as Order).mockResolvedValueOnce({ code: 'SXB' } as Order)
    renderCart(AN)

    fireEvent.click(await screen.findByRole('button', { name: 'Đặt mua 2 khóa' }))

    expect((await screen.findByTestId('vi-tri')).textContent).toBe('/don-hang {"created":2}')
    expect(createMock.mock.calls.map((call) => call[0])).toEqual([1, 2])
    expect(localStorage.getItem('spacex-cart')).toBe('[]')
  })

  it('một khóa lỗi thì khóa đó ở lại giỏ kèm lý do, khóa đã đặt được bỏ ra', async () => {
    boVaoGio(1, 2)
    createMock
      .mockResolvedValueOnce({ code: 'SXA' } as Order)
      .mockRejectedValueOnce(new ApiError(409, 'x', { detail: 'Khóa học chưa mở bán' }))
    renderCart(AN)

    fireEvent.click(await screen.findByRole('button', { name: 'Đặt mua 2 khóa' }))

    expect((await screen.findByRole('alert')).textContent).toContain('Python: Khóa học chưa mở bán')
    expect(screen.getByRole('link', { name: 'Xem 1 đơn vừa tạo' }).getAttribute('href')).toBe('/don-hang')
    expect(localStorage.getItem('spacex-cart')).toBe('[2]')
  })

  it('ghi rõ mỗi khóa một đơn và không thu tiền thật', async () => {
    boVaoGio(1)
    renderCart(AN)

    expect(await screen.findByText(/Mỗi khóa là một đơn riêng/)).not.toBeNull()
    expect(screen.getByText(/không thu tiền thật/)).not.toBeNull()
  })
})
