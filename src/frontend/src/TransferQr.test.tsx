import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import TransferQr from './TransferQr'

describe('TransferQr', () => {
  it('vẽ mã QR ngay trong trang dưới dạng hình có tên, không gọi dịch vụ ngoài', () => {
    const { container } = render(<TransferQr payload="00020101021238540010A000000727" />)

    const hinh = screen.getByRole('img', { name: 'Mã QR chuyển khoản' })
    expect(hinh.tagName.toLowerCase()).toBe('svg')
    expect(hinh.querySelector('path')?.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/)
    expect(container.querySelector('img')).toBeNull()
  })

  it('chuỗi khác nhau cho hình khác nhau', () => {
    const mot = render(<TransferQr payload="SXAAAAAAAA" />).container.querySelector('path')?.getAttribute('d')
    const hai = render(<TransferQr payload="SXBBBBBBBB" />).container.querySelector('path')?.getAttribute('d')

    expect(mot).not.toBe(hai)
  })

  // Máy quét cần nền sáng, mô-đun tối và viền trắng bốn ô, kể cả khi trang đang ở chế độ tối.
  it('luôn nền trắng chữ đen và chừa viền bốn ô', () => {
    render(<TransferQr payload="SXABCDEFGH" />)

    const hinh = screen.getByRole('img', { name: 'Mã QR chuyển khoản' })
    expect(hinh.querySelector('rect')?.getAttribute('fill')).toBe('#ffffff')
    expect(hinh.querySelector('path')?.getAttribute('fill')).toBe('#000000')
    expect(hinh.getAttribute('viewBox')).toMatch(/^-4 -4 /)
  })
})
