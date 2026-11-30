import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  fetchAdminEnrollments,
  grantEnrollment,
  revokeEnrollment,
  updateCategory,
} from './adminCatalogApi'
import { apiRequest } from './client'

vi.mock('./client', async (original) => ({ ...(await original<typeof import('./client')>()), apiRequest: vi.fn() }))

const apiRequestMock = vi.mocked(apiRequest)

const NHOM = { id: 2, slug: 'lap-trinh', name: 'Lập trình', sortOrder: 2, courseCount: 3 }
const GHI_DANH = {
  id: 5,
  userEmail: 'an@example.com',
  userDisplayName: 'An',
  courseId: 7,
  courseTitle: 'Excel',
  status: 'ACTIVE',
  source: 'ADMIN',
  grantedByName: 'Quản trị',
  createdAt: '2026-11-29T01:00:00Z',
}

beforeEach(() => apiRequestMock.mockReset())

describe('nhóm chương trình', () => {
  it('đọc danh sách kèm số khóa', async () => {
    apiRequestMock.mockResolvedValue([NHOM])

    await expect(fetchAdminCategories()).resolves.toEqual([NHOM])

    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/admin/categories')
  })

  it('thêm, sửa và xóa đúng đường dẫn', async () => {
    apiRequestMock.mockResolvedValue(NHOM)
    const input = { slug: 'lap-trinh', name: 'Lập trình', sortOrder: 2 }

    await createCategory(input)
    await updateCategory(2, input)
    await deleteCategory(2)

    expect(apiRequestMock.mock.calls).toEqual([
      ['POST', '/api/admin/categories', input],
      ['PUT', '/api/admin/categories/2', input],
      ['DELETE', '/api/admin/categories/2'],
    ])
  })

  it('từ chối phản hồi sai dạng', async () => {
    apiRequestMock.mockResolvedValue([{ ...NHOM, courseCount: '3' }])

    await expect(fetchAdminCategories()).rejects.toThrow('không đúng dạng')
  })
})

describe('ghi danh', () => {
  it('gửi bộ lọc và phân trang qua tham số', async () => {
    apiRequestMock.mockResolvedValue({ items: [GHI_DANH], page: 1, size: 20, totalItems: 21 })

    const result = await fetchAdminEnrollments({ courseId: 7, status: 'ACTIVE', q: 'a&b' }, 1)

    expect(result.items).toEqual([GHI_DANH])
    expect(apiRequestMock).toHaveBeenCalledWith(
      'GET',
      '/api/admin/enrollments?page=1&size=20&courseId=7&status=ACTIVE&q=a%26b',
    )
  })

  it('người cấp có thể trống; trạng thái lạ bị từ chối', async () => {
    apiRequestMock.mockResolvedValueOnce({
      items: [{ ...GHI_DANH, source: 'ORDER', grantedByName: null }],
      page: 0,
      size: 20,
      totalItems: 1,
    })
    apiRequestMock.mockResolvedValueOnce({ items: [{ ...GHI_DANH, status: 'X' }], page: 0, size: 20, totalItems: 1 })

    expect((await fetchAdminEnrollments({}, 0)).items[0].grantedByName).toBeNull()
    await expect(fetchAdminEnrollments({}, 0)).rejects.toThrow('không đúng dạng')
  })

  it('cấp quyền chỉ gửi email và mã khóa; thu hồi gọi đúng đường dẫn', async () => {
    apiRequestMock.mockResolvedValue(GHI_DANH)

    await grantEnrollment('an@example.com', 7)
    await revokeEnrollment(5)

    expect(apiRequestMock.mock.calls).toEqual([
      ['POST', '/api/admin/enrollments', { email: 'an@example.com', courseId: 7 }],
      ['POST', '/api/admin/enrollments/5/revoke'],
    ])
  })
})
