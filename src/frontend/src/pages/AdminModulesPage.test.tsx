import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAdminCourses, type AdminCourse } from '../adminApi'
import { createAdminModule, deleteAdminModule, fetchAdminModules, updateAdminModule } from '../adminCatalogApi'
import { AuthContext, type AuthState } from '../useAuth'
import AdminModulesPage from './AdminModulesPage'

vi.mock('../adminApi', () => ({ fetchAdminCourses: vi.fn() }))
vi.mock('../adminCatalogApi', () => ({
  fetchAdminModules: vi.fn(),
  createAdminModule: vi.fn(),
  updateAdminModule: vi.fn(),
  deleteAdminModule: vi.fn(),
}))

const QUAN_TRI: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Quản trị', email: 'qt@example.com', role: 'ADMIN' },
}
const HOC_VIEN: AuthState = {
  status: 'authenticated',
  user: { displayName: 'An', email: 'an@example.com', role: 'LEARNER' },
}

function khoa(id: number, title: string): AdminCourse {
  return {
    id,
    slug: `khoa-${id}`,
    title,
    description: null,
    sortOrder: id,
    status: 'PUBLISHED',
    tuitionVnd: 0,
    categoryId: 1,
    level: 'BASIC',
    totalHours: 0,
    accessType: 'PAID',
    coverImageUrl: null,
  }
}

const MODULE_A = { id: 5, courseId: 2, title: 'Làm quen', contentMd: 'Mô tả', sortOrder: 1 }

function renderPage(auth: AuthState = QUAN_TRI) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <AdminModulesPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

async function chonKhoa() {
  fireEvent.change(await screen.findByLabelText('Khóa học'), { target: { value: '2' } })
}

beforeEach(() => {
  vi.mocked(fetchAdminCourses).mockReset().mockResolvedValue([khoa(1, 'Python cơ bản'), khoa(2, 'Excel văn phòng')])
  vi.mocked(fetchAdminModules).mockReset().mockResolvedValue([MODULE_A])
  vi.mocked(createAdminModule).mockReset().mockResolvedValue(MODULE_A)
  vi.mocked(updateAdminModule).mockReset().mockResolvedValue(MODULE_A)
  vi.mocked(deleteAdminModule).mockReset().mockResolvedValue(undefined)
})

describe('AdminModulesPage', () => {
  it('học viên không thấy trang và không gọi API', () => {
    renderPage(HOC_VIEN)

    expect(screen.getByRole('alert').textContent).toContain('không có quyền')
    expect(fetchAdminCourses).not.toHaveBeenCalled()
  })

  it('chọn khóa thì liệt kê module của khóa đó', async () => {
    renderPage()

    await chonKhoa()

    expect(await screen.findByText('Làm quen')).not.toBeNull()
    expect(fetchAdminModules).toHaveBeenCalledWith(2)
  })

  it('thêm module gửi tên đã cắt khoảng trắng, mô tả và thứ tự rồi tải lại danh sách', async () => {
    renderPage()
    await chonKhoa()
    await screen.findByText('Làm quen')
    const form = screen.getByRole('form', { name: 'Thêm module' })

    fireEvent.change(within(form).getByLabelText('Tên module'), { target: { value: '  Nâng cao  ' } })
    fireEvent.change(within(form).getByLabelText('Mô tả'), { target: { value: 'Phần sau' } })
    fireEvent.change(within(form).getByLabelText('Thứ tự'), { target: { value: '2' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Thêm module' }))

    await waitFor(() =>
      expect(createAdminModule).toHaveBeenCalledWith(2, { title: 'Nâng cao', contentMd: 'Phần sau', sortOrder: 2 }),
    )
    await waitFor(() => expect(fetchAdminModules).toHaveBeenCalledTimes(2))
    expect(await screen.findByRole('status')).not.toBeNull()
  })

  it('tên trống thì báo lỗi và không gọi API', async () => {
    renderPage()
    await chonKhoa()
    await screen.findByText('Làm quen')
    const form = screen.getByRole('form', { name: 'Thêm module' })

    fireEvent.click(within(form).getByRole('button', { name: 'Thêm module' }))

    expect((await within(form).findByRole('alert')).textContent).toContain('tên module')
    expect(createAdminModule).not.toHaveBeenCalled()
  })

  it('xóa module phải xác nhận và nói rõ các bài được giữ lại', async () => {
    renderPage()
    await chonKhoa()
    fireEvent.click(await screen.findByRole('button', { name: 'Xóa module Làm quen' }))

    expect(screen.getByText(/Các bài trong module vẫn được giữ/)).not.toBeNull()
    expect(deleteAdminModule).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xóa' }))

    await waitFor(() => expect(deleteAdminModule).toHaveBeenCalledWith(5))
  })

  it('sửa module gửi lại tên, mô tả và thứ tự mới', async () => {
    renderPage()
    await chonKhoa()
    fireEvent.click(await screen.findByRole('button', { name: 'Sửa module Làm quen' }))
    const form = screen.getByRole('form', { name: 'Sửa module Làm quen' })

    fireEvent.change(within(form).getByLabelText('Tên module'), { target: { value: 'Mở đầu' } })
    fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }))

    await waitFor(() =>
      expect(updateAdminModule).toHaveBeenCalledWith(5, { title: 'Mở đầu', contentMd: 'Mô tả', sortOrder: 1 }),
    )
  })
})
