import { useMemo, useSyncExternalStore } from 'react'

// Giỏ hàng nằm ở trình duyệt và chỉ giữ mã khóa: tên, giá và việc còn bán hay không luôn lấy từ máy chủ, đơn hàng do
// máy chủ tự tính giá. Mỗi khóa trong giỏ thành một đơn riêng.
export const MAX_CART_ITEMS = 20
const KEY = 'spacex-cart'

// Dùng khi trình duyệt không cho ghi localStorage: giỏ vẫn sống trong lần xem này.
let unsaved: string | null = null
const listeners = new Set<() => void>()

function snapshot(): string {
  if (unsaved !== null) return unsaved
  try {
    return localStorage.getItem(KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

function parse(raw: string): number[] {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(value)) return []
  const ids = value.filter((id): id is number => Number.isInteger(id) && id > 0)
  return [...new Set(ids)].slice(0, MAX_CART_ITEMS)
}

function write(ids: number[]) {
  const raw = JSON.stringify(ids)
  try {
    localStorage.setItem(KEY, raw)
    unsaved = null
  } catch {
    unsaved = raw
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  // Thẻ trình duyệt khác sửa giỏ.
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useCart() {
  const raw = useSyncExternalStore(subscribe, snapshot)
  const ids = useMemo(() => parse(raw), [raw])
  return {
    ids,
    has: (id: number) => ids.includes(id),
    // Đọc lại giỏ lúc ghi để nhiều lần gọi liên tiếp không ghi đè nhau.
    add(id: number) {
      const current = parse(snapshot())
      if (!current.includes(id) && current.length < MAX_CART_ITEMS) write([...current, id])
    },
    remove(...removed: number[]) {
      write(parse(snapshot()).filter((id) => !removed.includes(id)))
    },
    clear() {
      write([])
    },
  }
}
