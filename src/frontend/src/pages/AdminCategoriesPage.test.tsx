import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCategory, deleteCategory, fetchAdminCategories, updateCategory } from '../adminCatalogApi'
import { ApiError } from '../client'
import { AuthContext, type AuthState } from '../useAuth'
import AdminCategoriesPage from './AdminCategoriesPage'

vi.mock('../adminCatalogApi', () => ({
  fetchAdminCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))

const fetchMock = vi.mocked(fetchAdminCategories)
const createMock = vi.mocked(createCategory)
const updateMock = vi.mocked(updateCategory)
const deleteMock = vi.mocked(deleteCategory)

const QUAN_TRI: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Quản trị', email: 'qt@example.com', role: 'ADMIN' },
}
const HOC_SINH: AuthState = {
  status: 'authenticated',
  user: { displayName: 'An', email: 'an@example.com', role: 'LEARNER' },
}

const CO_KHOA = { id: 1, slug: 'tin-hoc', name: 'Tin học phổ thông', sortOrder: 1, courseCount: 7 }
const TRONG = { id: 2, slug: 'lap-trinh', name: 'Lập trình', sortOrder: 2, courseCount: 0 }

function renderPage(auth: AuthState = QUAN_TRI) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <AdminCategoriesPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

async function dong(name: string) {
  return within((await screen.findByText(name)).closest('li') as HTMLElement)
}

function dien(label: string, value: string, scope = screen.getByRole('form', { name: 'Thêm nhóm' })) {
  fireEvent.change(within(scope).getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue([CO_KHOA, TRONG])
  createMock.mockReset().mockResolvedValue(TRONG)
  updateMock.mockReset().mockResolvedValue(TRONG)
  deleteMock.mockReset().mockResolvedValue(undefined)
})

describe('AdminCategoriesPage', () => {
  it('học sinh không thấy trang và không gọi API', async () => {
    renderPage(HOC_SINH)

    expect(screen.getByRole('alert').textContent).toContain('không có quyền')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('liệt kê nhóm kèm số khóa; nhóm còn khóa không có nút xóa', async () => {
    renderPage()

    const coKhoa = await dong('Tin học phổ thông')
    expect(coKhoa.getByText('7 khóa')).not.toBeNull()
    expect(coKhoa.queryByRole('button', { name: /Xóa/ })).toBeNull()
    expect((await dong('Lập trình')).getByRole('button', { name: 'Xóa nhóm Lập trình' })).not.toBeNull()
  })

  it('thêm nhóm: gửi giá trị đã cắt khoảng trắng, báo xong và tải lại', async () => {
    renderPage()
    await screen.findByText('Lập trình')

    dien('Tên nhóm', ' Đồ họa ')
    dien('Slug', 'do-hoa')
    dien('Thứ tự', '3')
    fireEvent.click(screen.getByRole('button', { name: 'Thêm nhóm' }))

    expect(await screen.findByText('Đã thêm nhóm.')).not.toBeNull()
    expect(createMock).toHaveBeenCalledWith({ name: 'Đồ họa', slug: 'do-hoa', sortOrder: 3 })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })

  it('thiếu tên hoặc thứ tự sai thì không gọi API', async () => {
    renderPage()
    await screen.findByText('Lập trình')

    dien('Thứ tự', '-1')
    fireEvent.click(screen.getByRole('button', { name: 'Thêm nhóm' }))

    expect(await screen.findByRole('alert')).not.toBeNull()
    expect(createMock).not.toHaveBeenCalled()
  })

  it('sửa nhóm có sẵn giá trị và hiện lỗi của máy chủ', async () => {
    updateMock.mockRejectedValue(new ApiError(409, 'Slug nhóm đã tồn tại', { detail: 'Slug nhóm đã tồn tại' }))
    renderPage()

    fireEvent.click((await dong('Lập trình')).getByRole('button', { name: 'Sửa nhóm Lập trình' }))
    const form = screen.getByRole('form', { name: 'Sửa nhóm Lập trình' })
    expect((within(form).getByLabelText('Slug') as HTMLInputElement).value).toBe('lap-trinh')
    dien('Slug', 'tin-hoc', form)
    fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }))

    expect(await screen.findByText('Slug nhóm đã tồn tại')).not.toBeNull()
    expect(updateMock).toHaveBeenCalledWith(2, { name: 'Lập trình', slug: 'tin-hoc', sortOrder: 2 })
  })

  it('xóa phải xác nhận; Hủy thì không xóa', async () => {
    renderPage()
    const trong = await dong('Lập trình')

    fireEvent.click(trong.getByRole('button', { name: 'Xóa nhóm Lập trình' }))
    fireEvent.click(trong.getByRole('button', { name: 'Hủy' }))
    expect(deleteMock).not.toHaveBeenCalled()

    fireEvent.click(trong.getByRole('button', { name: 'Xóa nhóm Lập trình' }))
    fireEvent.click(trong.getByRole('button', { name: 'Xác nhận xóa' }))

    expect(await screen.findByText('Đã xóa nhóm.')).not.toBeNull()
    expect(deleteMock).toHaveBeenCalledWith(2)
  })
})
