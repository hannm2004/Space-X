import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAdminCourses } from '../adminApi'
import { fetchAdminEnrollments, grantEnrollment, revokeEnrollment, type AdminEnrollment } from '../adminCatalogApi'
import { ApiError } from '../client'
import { AuthContext, type AuthState } from '../useAuth'
import AdminEnrollmentsPage from './AdminEnrollmentsPage'

vi.mock('../adminApi', () => ({ fetchAdminCourses: vi.fn() }))
vi.mock('../adminCatalogApi', () => ({
  fetchAdminEnrollments: vi.fn(),
  grantEnrollment: vi.fn(),
  revokeEnrollment: vi.fn(),
}))

const coursesMock = vi.mocked(fetchAdminCourses)
const fetchMock = vi.mocked(fetchAdminEnrollments)
const grantMock = vi.mocked(grantEnrollment)
const revokeMock = vi.mocked(revokeEnrollment)

const QUAN_TRI: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Quản trị', email: 'qt@example.com', role: 'ADMIN' },
}

const CAP_TAY: AdminEnrollment = {
  id: 5,
  userEmail: 'an@example.com',
  userDisplayName: 'Nguyễn An',
  courseId: 7,
  courseTitle: 'Excel',
  status: 'ACTIVE',
  source: 'ADMIN',
  grantedByName: 'Quản trị',
  createdAt: '2026-11-29T01:00:00Z',
}
const MUA: AdminEnrollment = {
  ...CAP_TAY,
  id: 6,
  userEmail: 'binh@example.com',
  userDisplayName: 'Trần Bình',
  source: 'ORDER',
  grantedByName: null,
}

function trang(items: AdminEnrollment[]) {
  return { items, page: 0, size: 20, totalItems: items.length }
}

function renderPage(path = '/quan-tri/ghi-danh') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ state: QUAN_TRI, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <AdminEnrollmentsPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

async function dong(email: string) {
  return within((await screen.findByText(new RegExp(email))).closest('li') as HTMLElement)
}

beforeEach(() => {
  coursesMock.mockReset().mockResolvedValue([
    { id: 7, title: 'Excel', status: 'PUBLISHED' },
    { id: 8, title: 'Khóa nháp', status: 'DRAFT' },
  ] as never)
  fetchMock.mockReset().mockResolvedValue(trang([CAP_TAY, MUA]))
  grantMock.mockReset().mockResolvedValue(CAP_TAY)
  revokeMock.mockReset().mockResolvedValue({ ...CAP_TAY, status: 'REVOKED' })
})

describe('AdminEnrollmentsPage', () => {
  it('hiện người học, khóa, nguồn, người cấp và trạng thái bằng chữ', async () => {
    renderPage()

    const an = await dong('an@example.com')
    expect(an.getByText('Excel')).not.toBeNull()
    expect(an.getByText('Đang học')).not.toBeNull()
    expect(an.getByText(/Cấp tay bởi Quản trị/)).not.toBeNull()
    expect(fetchMock).toHaveBeenCalledWith({}, 0)
  })

  it('đọc bộ lọc từ địa chỉ trang, bỏ giá trị lạ', async () => {
    renderPage('/quan-tri/ghi-danh?khoa=7&trangThai=REVOKED&q=an&page=1')

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith({ courseId: 7, status: 'REVOKED', q: 'an' }, 1))
  })

  it('cấp quyền: chỉ chọn được khóa đã đăng, gửi email và khóa rồi tải lại', async () => {
    renderPage()
    const form = within(await screen.findByRole('form', { name: 'Cấp quyền học' }))
    await form.findByRole('option', { name: 'Excel' })
    expect(form.queryByRole('option', { name: 'Khóa nháp' })).toBeNull()

    fireEvent.change(form.getByLabelText('Email người học'), { target: { value: ' an@example.com ' } })
    fireEvent.change(form.getByLabelText('Khóa học'), { target: { value: '7' } })
    fireEvent.click(form.getByRole('button', { name: 'Cấp quyền' }))

    expect(await screen.findByText('Đã cấp quyền học.')).not.toBeNull()
    expect(grantMock).toHaveBeenCalledWith('an@example.com', 7)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })

  it('lỗi cấp quyền hiện đúng lý do của máy chủ', async () => {
    grantMock.mockRejectedValue(new ApiError(409, 'Người dùng đã có quyền học khóa này', { detail: 'Người dùng đã có quyền học khóa này' }))
    renderPage()
    const form = within(await screen.findByRole('form', { name: 'Cấp quyền học' }))
    await form.findByRole('option', { name: 'Excel' })

    fireEvent.change(form.getByLabelText('Email người học'), { target: { value: 'an@example.com' } })
    fireEvent.change(form.getByLabelText('Khóa học'), { target: { value: '7' } })
    fireEvent.click(form.getByRole('button', { name: 'Cấp quyền' }))

    expect(await screen.findByText('Người dùng đã có quyền học khóa này')).not.toBeNull()
  })

  it('thu hồi phải xác nhận rồi đổi trạng thái tại chỗ', async () => {
    renderPage()
    const an = await dong('an@example.com')

    fireEvent.click(an.getByRole('button', { name: 'Thu hồi quyền của an@example.com ở khóa Excel' }))
    expect(revokeMock).not.toHaveBeenCalled()
    fireEvent.click(an.getByRole('button', { name: 'Xác nhận thu hồi' }))

    expect(await an.findByText('Đã thu hồi')).not.toBeNull()
    expect(revokeMock).toHaveBeenCalledWith(5)
  })

  it('quyền mua bằng đơn không thu hồi ở đây mà dẫn sang trang đơn hàng', async () => {
    renderPage()
    const binh = await dong('binh@example.com')

    expect(binh.queryByRole('button', { name: /Thu hồi/ })).toBeNull()
    expect(binh.getByRole('link', { name: 'Hoàn tiền ở trang đơn hàng' }).getAttribute('href')).toBe(
      '/quan-tri/don-hang?q=binh%40example.com',
    )
  })
})
