import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_CART_ITEMS, useCart } from './cartStore'

beforeEach(() => localStorage.clear())

describe('useCart', () => {
  it('thêm, bỏ và xóa hết; mỗi khóa chỉ một lần', () => {
    const { result } = renderHook(() => useCart())
    expect(result.current.ids).toEqual([])

    act(() => result.current.add(7))
    act(() => result.current.add(7))
    act(() => result.current.add(9))
    expect(result.current.ids).toEqual([7, 9])
    expect(result.current.has(7)).toBe(true)

    act(() => result.current.remove(7))
    expect(result.current.ids).toEqual([9])
    act(() => result.current.clear())
    expect(result.current.ids).toEqual([])
  })

  // Chỉ lưu mã khóa: giá luôn lấy từ máy chủ.
  it('lưu mã khóa vào localStorage và mọi nơi dùng giỏ cùng thấy thay đổi', () => {
    const dau = renderHook(() => useCart())
    const cuoi = renderHook(() => useCart())

    act(() => dau.result.current.add(3))

    expect(cuoi.result.current.ids).toEqual([3])
    expect(localStorage.getItem('spacex-cart')).toBe('[3]')
  })

  it('dữ liệu hỏng hoặc bị sửa tay thì bỏ phần sai', () => {
    for (const [raw, expected] of [
      ['khong phai json', []],
      ['{"a":1}', []],
      ['[1,"2",-3,4.5,1,6]', [1, 6]],
    ] as const) {
      localStorage.setItem('spacex-cart', raw)
      const { result, unmount } = renderHook(() => useCart())
      expect(result.current.ids, raw).toEqual(expected)
      unmount()
    }
  })

  it('không chứa quá số khóa tối đa', () => {
    const { result } = renderHook(() => useCart())

    act(() => {
      for (let id = 1; id <= MAX_CART_ITEMS + 5; id++) result.current.add(id)
    })

    expect(result.current.ids).toHaveLength(MAX_CART_ITEMS)
  })

  it('trình duyệt chặn localStorage thì giỏ vẫn dùng được trong lần xem này', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bị chặn')
    })
    const { result } = renderHook(() => useCart())

    act(() => result.current.add(5))

    expect(result.current.ids).toEqual([5])
    spy.mockRestore()
    act(() => result.current.clear())
  })
})
