import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import GoogleSignIn from './GoogleSignIn'
import { fetchGoogleEnabled } from './providersApi'

vi.mock('./providersApi', () => ({ fetchGoogleEnabled: vi.fn() }))

const fetchGoogleEnabledMock = vi.mocked(fetchGoogleEnabled)

beforeEach(() => {
  fetchGoogleEnabledMock.mockReset()
})

// L6: chưa cấu hình Google thì không có đường dẫn /oauth2/..., nút bấm vào chỉ ra trang giao diện nên phải ẩn.
describe('GoogleSignIn', () => {
  it('máy chủ báo Google đang tắt thì ẩn nút và cả chữ "hoặc"', async () => {
    fetchGoogleEnabledMock.mockResolvedValue(false)

    const { container } = render(<GoogleSignIn label="Đăng nhập bằng Google" />)

    await waitFor(() => expect(screen.queryByRole('link', { name: 'Đăng nhập bằng Google' })).toBeNull())
    expect(container.textContent).not.toContain('hoặc')
  })

  it('máy chủ báo Google đang bật thì hiện nút trỏ tới đường dẫn của máy chủ', async () => {
    fetchGoogleEnabledMock.mockResolvedValue(true)

    render(<GoogleSignIn label="Đăng nhập bằng Google" />)

    const link = await screen.findByRole('link', { name: 'Đăng nhập bằng Google' })
    expect(link.getAttribute('href')).toBe('/oauth2/authorization/google')
  })

  it('không hỏi được máy chủ thì vẫn hiện nút, không giấu nhầm khi mạng chập chờn', async () => {
    fetchGoogleEnabledMock.mockRejectedValue(new Error('mất mạng'))

    render(<GoogleSignIn label="Đăng nhập bằng Google" />)

    await waitFor(() => expect(fetchGoogleEnabledMock).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('link', { name: 'Đăng nhập bằng Google' })).not.toBeNull()
  })
})
