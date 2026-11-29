import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './client'
import { fetchSitePage } from './siteApi'

vi.mock('./client', async (original) => ({ ...(await original<typeof import('./client')>()), apiRequest: vi.fn() }))

const apiRequestMock = vi.mocked(apiRequest)

beforeEach(() => apiRequestMock.mockReset())

describe('fetchSitePage', () => {
  it('gọi đúng đường dẫn, slug được mã hóa, trả đủ trường', async () => {
    apiRequestMock.mockResolvedValue({ slug: 'lien-he', title: 'Liên hệ', path: '/lien-he', contentMd: 'x' })

    await expect(fetchSitePage('a/b')).resolves.toEqual({ slug: 'lien-he', title: 'Liên hệ', contentMd: 'x' })
    expect(apiRequestMock).toHaveBeenCalledWith('GET', '/api/site/pages/a%2Fb')
  })

  it('từ chối phản hồi sai dạng', async () => {
    apiRequestMock.mockResolvedValue({ slug: 'lien-he', title: 'Liên hệ' })

    await expect(fetchSitePage('lien-he')).rejects.toThrow()
  })
})
