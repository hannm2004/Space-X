import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createLesson,
  fetchAdminCourses,
  fetchAdminLesson,
  fetchLessonImages,
  updateLesson,
  type AdminCourse,
  type AdminLesson,
} from '../adminApi'
import { fetchAdminModules } from '../adminCatalogApi'
import { AuthProvider } from '../AuthContext'
import { fetchCurrentUser } from '../authApi'
import AdminLessonEditPage from './AdminLessonEditPage'

vi.mock('../adminApi', () => ({
  fetchAdminCourses: vi.fn(),
  fetchAdminLesson: vi.fn(),
  createLesson: vi.fn(),
  updateLesson: vi.fn(),
  setLessonStatus: vi.fn(),
  fetchLessonImages: vi.fn(),
  uploadLessonImage: vi.fn(),
  deleteImage: vi.fn(),
  setImageCover: vi.fn(),
  clearImageCover: vi.fn(),
}))
vi.mock('../adminCatalogApi', () => ({ fetchAdminModules: vi.fn() }))
vi.mock('../authApi', () => ({
  fetchCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  changePassword: vi.fn(),
}))

function khoa(id: number, title: string): AdminCourse {
  return {
    id,
    slug: `khoa-${id}`,
    title,
    description: null,
    sortOrder: id,
    status: 'PUBLISHED',
    tuitionVnd: 0,
    categoryId: 3,
    level: 'BASIC',
    totalHours: 0,
    accessType: 'PAID',
  }
}

const BAI: AdminLesson = {
  id: 3,
  courseId: 5,
  slug: 'may-tinh-la-gi',
  title: 'Máy tính là gì',
  summary: null,
  status: 'DRAFT',
  sortOrder: 2,
  contentMd: '# Nội dung',
  moduleId: 10,
}

const MODULES_KHOA_5 = [
  { id: 10, courseId: 5, title: 'Làm quen', contentMd: '', sortOrder: 1 },
  { id: 11, courseId: 5, title: 'Nâng cao', contentMd: '', sortOrder: 2 },
]

function renderPage(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <Routes>
          <Route path="/quan-tri/bai-hoc/moi" element={<AdminLessonEditPage />} />
          <Route path="/quan-tri/bai-hoc/:lessonId/sua" element={<AdminLessonEditPage />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

function moduleSelect() {
  return screen.getByLabelText('Module (không bắt buộc)') as HTMLSelectElement
}

beforeEach(() => {
  vi.mocked(fetchCurrentUser).mockReset().mockResolvedValue({ displayName: 'Quản trị', email: 'qt@example.com', role: 'ADMIN' })
  vi.mocked(fetchAdminCourses).mockReset().mockResolvedValue([khoa(5, 'Excel'), khoa(6, 'Python')])
  vi.mocked(fetchAdminLesson).mockReset().mockResolvedValue(BAI)
  vi.mocked(fetchLessonImages).mockReset().mockResolvedValue([])
  vi.mocked(updateLesson).mockReset().mockResolvedValue(BAI)
  vi.mocked(createLesson).mockReset().mockResolvedValue(BAI)
  vi.mocked(fetchAdminModules)
    .mockReset()
    .mockImplementation(async (courseId) => (courseId === 5 ? MODULES_KHOA_5 : []))
})

describe('AdminLessonEditPage — module của bài', () => {
  it('sửa bài: ô Module liệt kê module của khóa và chọn sẵn module hiện tại', async () => {
    renderPage('/quan-tri/bai-hoc/3/sua')

    await screen.findByRole('heading', { level: 1, name: 'Sửa bài học' })
    await screen.findByRole('option', { name: 'Nâng cao' })

    expect(moduleSelect().value).toBe('10')
    expect(Array.from(moduleSelect().options).map((o) => o.textContent)).toEqual([
      'Không thuộc module nào',
      'Làm quen',
      'Nâng cao',
    ])
    expect(fetchAdminModules).toHaveBeenCalledWith(5)
  })

  it('lưu gửi moduleId đã chọn', async () => {
    renderPage('/quan-tri/bai-hoc/3/sua')
    await screen.findByRole('option', { name: 'Nâng cao' })

    fireEvent.change(moduleSelect(), { target: { value: '11' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu bài' }))

    await waitFor(() =>
      expect(updateLesson).toHaveBeenCalledWith(3, expect.objectContaining({ courseId: 5, moduleId: 11 })),
    )
  })

  it('chọn "Không thuộc module nào" thì không gửi moduleId (bỏ gán)', async () => {
    renderPage('/quan-tri/bai-hoc/3/sua')
    await screen.findByRole('option', { name: 'Nâng cao' })

    fireEvent.change(moduleSelect(), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu bài' }))

    await waitFor(() => expect(updateLesson).toHaveBeenCalled())
    expect(vi.mocked(updateLesson).mock.calls[0][1]).not.toHaveProperty('moduleId')
  })

  it('đổi khóa thì module cũ bị bỏ chọn và danh sách module đổi theo khóa mới', async () => {
    renderPage('/quan-tri/bai-hoc/3/sua')
    await screen.findByRole('option', { name: 'Nâng cao' })

    fireEvent.change(screen.getByLabelText('Khóa học'), { target: { value: '6' } })

    await waitFor(() => expect(fetchAdminModules).toHaveBeenCalledWith(6))
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Nâng cao' })).toBeNull())
    expect(moduleSelect().value).toBe('')
  })

  it('không tải được module thì vẫn lưu được bài, chỉ không có lựa chọn module', async () => {
    vi.mocked(fetchAdminModules).mockRejectedValue(new Error('mất mạng'))
    vi.mocked(fetchAdminLesson).mockResolvedValue({ ...BAI, moduleId: null })
    renderPage('/quan-tri/bai-hoc/3/sua')
    await screen.findByRole('heading', { level: 1, name: 'Sửa bài học' })

    fireEvent.click(screen.getByRole('button', { name: 'Lưu bài' }))

    await waitFor(() => expect(updateLesson).toHaveBeenCalled())
  })
})
