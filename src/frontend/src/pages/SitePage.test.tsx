import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../client'
import { fetchSitePage } from '../siteApi'
import SitePage from './SitePage'

vi.mock('../siteApi', () => ({ fetchSitePage: vi.fn() }))

const fetchMock = vi.mocked(fetchSitePage)

const TRANG = {
  slug: 'huong-dan-thanh-toan',
  title: 'Hướng dẫn thanh toán',
  contentMd: 'Mở đầu.\n\n## Cách đặt mua\n\nBước một.\n\n## Hoàn tiền\n\nThủ công.',
}

function renderPage(path = '/huong-dan-thanh-toan') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SitePage slug="huong-dan-thanh-toan" />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(TRANG)
})

describe('SitePage', () => {
  it('tải nội dung từ máy chủ, có mục lục liên kết tới từng mục', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Hướng dẫn thanh toán' })).not.toBeNull()
    expect(fetchMock).toHaveBeenCalledWith('huong-dan-thanh-toan')
    expect(screen.getByRole('heading', { level: 3, name: 'Cách đặt mua' }).id).toBe('muc-cach-dat-mua')
    const mucLuc = screen.getByRole('navigation', { name: 'Mục lục' })
    expect(mucLuc.querySelectorAll('a')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Hoàn tiền' }).getAttribute('href')).toBe(
      '/huong-dan-thanh-toan#muc-hoan-tien',
    )
  })

  it('địa chỉ có #mục thì cuộn tới mục đó sau khi tải xong', async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll

    renderPage('/huong-dan-thanh-toan#muc-hoan-tien')

    await screen.findByRole('heading', { level: 3, name: 'Hoàn tiền' })
    await waitFor(() => expect(scroll).toHaveBeenCalled())
    expect((scroll.mock.contexts[0] as Element).id).toBe('muc-hoan-tien')
  })

  it('tải lỗi thì báo lỗi và thử lại được', async () => {
    fetchMock.mockRejectedValueOnce(new ApiError(502, 'x')).mockResolvedValueOnce(TRANG)

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Hướng dẫn thanh toán' })).not.toBeNull()
  })
})
