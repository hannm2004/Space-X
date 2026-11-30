import type { OrderStatus } from './orderApi'

// Chữ hiển thị trạng thái đơn, dùng chung cho trang người mua và trang quản trị.
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  EXPIRED: 'Hết hạn',
  REFUNDED: 'Đã hoàn tiền',
}

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]

// Máy chủ gửi giờ UTC (hậu tố Z); hiện theo giờ của người xem.
export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('vi-VN')
}
