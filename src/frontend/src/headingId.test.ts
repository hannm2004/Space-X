import { describe, expect, it } from 'vitest'
import { headingId } from './headingId'

// Cùng quy tắc với HeadingAnchors ở backend: chatbot dựng liên kết tới mục theo đúng id này.
describe('headingId', () => {
  it('bỏ dấu tiếng Việt, chữ thường, nối bằng gạch ngang, có tiền tố "muc-"', () => {
    expect(headingId('Chuyển khoản và xác nhận')).toBe('muc-chuyen-khoan-va-xac-nhan')
    expect(headingId('Đơn hàng hết hạn')).toBe('muc-don-hang-het-han')
    expect(headingId('  Mạng LAN (cục bộ) — 2026!  ')).toBe('muc-mang-lan-cuc-bo-2026')
    expect(headingId('**Đậm** và `mã`')).toBe('muc-dam-va-ma')
  })

  it('tiêu đề không có chữ hay số', () => {
    expect(headingId('???')).toBe('muc')
  })
})
