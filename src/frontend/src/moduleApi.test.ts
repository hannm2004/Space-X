import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './client'
import { fetchModules } from './moduleApi'

vi.mock('./client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./client')>()
  return { ...actual, apiRequest: vi.fn() }
})

const apiRequestMock = vi.mocked(apiRequest)

beforeEach(() => {
  apiRequestMock.mockReset()
})

describe('fetchModules', () => {
  it('gọi GET đúng đường dẫn của khóa (mã hóa slug) và trả danh sách module', async () => {
    apiRequestMock.mockResolvedValue([{ id: 8, title: 'Làm quen', sortOrder: 1 }])

    await expect(fetchModules('excel van phong')).resolves.toEqual([{ id: 8, title: 'Làm quen', sortOrder: 1 }])

    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/courses/excel%20van%20phong/modules')
  })

  it('từ chối dữ liệu sai dạng', async () => {
    apiRequestMock.mockResolvedValue([{ id: 'x', title: 'Làm quen', sortOrder: 1 }])

    await expect(fetchModules('excel')).rejects.toThrow()
  })
})
