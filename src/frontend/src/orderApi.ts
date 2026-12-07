import { asCourseAccessType, type CourseAccessType } from './catalogApi'
import { apiRequest } from './client'
import { ORDER_STATUSES } from './orderLabels'
import { asBoolean, asList, asNullableString, asNumber, asRecord, asString, BAD_SHAPE } from './parse'

// Ghi danh và đơn hàng (docs/API.md). Giá, người mua và trạng thái đơn do máy chủ quyết định: trình duyệt chỉ gửi
// khóa muốn mua.

export type OrderStatus = 'PENDING_PAYMENT' | 'PAID' | 'EXPIRED' | 'REFUNDED'
export type EnrollmentSource = 'FREE' | 'ORDER' | 'ADMIN' | 'MIGRATION'

export type TransferInstructions = {
  bankName: string
  accountNumber: string
  accountName: string
  amountVnd: number
  content: string
  qrPayload: string
}
export type Order = {
  code: string
  status: OrderStatus
  amountVnd: number
  courseId: number
  courseSlug: string
  courseTitle: string
  createdAt: string
  expiresAt: string
  paidAt: string | null
  // Chỉ có khi đơn đang chờ thanh toán.
  transfer: TransferInstructions | null
}
export type MyCourse = {
  courseId: number
  courseSlug: string
  courseTitle: string
  accessType: CourseAccessType
  source: EnrollmentSource
}
export type AdminOrder = {
  id: number
  code: string
  status: OrderStatus
  amountVnd: number
  courseId: number
  courseTitle: string
  userEmail: string
  userDisplayName: string
  createdAt: string
  expiresAt: string
  paidAt: string | null
  needsRefund: boolean
}
export type AdminOrderPage = { items: AdminOrder[]; page: number; size: number; totalItems: number }
export type AdminOrderFilter = { status?: OrderStatus; q?: string; needsRefund?: boolean }

const ADMIN_PAGE_SIZE = 20

function asOrderStatus(value: unknown): OrderStatus {
  const found = ORDER_STATUSES.find((status) => status === value)
  if (!found) throw new Error(BAD_SHAPE)
  return found
}

function asSource(value: unknown): EnrollmentSource {
  if (value !== 'FREE' && value !== 'ORDER' && value !== 'ADMIN' && value !== 'MIGRATION') throw new Error(BAD_SHAPE)
  return value
}

function parseTransfer(value: unknown): TransferInstructions | null {
  if (value === null) return null
  const record = asRecord(value)
  return {
    bankName: asString(record.bankName),
    accountNumber: asString(record.accountNumber),
    accountName: asString(record.accountName),
    amountVnd: asNumber(record.amountVnd),
    content: asString(record.content),
    qrPayload: asString(record.qrPayload),
  }
}

function parseOrder(value: unknown): Order {
  const record = asRecord(value)
  return {
    code: asString(record.code),
    status: asOrderStatus(record.status),
    amountVnd: asNumber(record.amountVnd),
    courseId: asNumber(record.courseId),
    courseSlug: asString(record.courseSlug),
    courseTitle: asString(record.courseTitle),
    createdAt: asString(record.createdAt),
    expiresAt: asString(record.expiresAt),
    paidAt: asNullableString(record.paidAt),
    transfer: parseTransfer(record.transfer),
  }
}

function parseMyCourse(value: unknown): MyCourse {
  const record = asRecord(value)
  return {
    courseId: asNumber(record.courseId),
    courseSlug: asString(record.courseSlug),
    courseTitle: asString(record.courseTitle),
    accessType: asCourseAccessType(record.accessType),
    source: asSource(record.source),
  }
}

function parseAdminOrder(value: unknown): AdminOrder {
  const record = asRecord(value)
  return {
    id: asNumber(record.id),
    code: asString(record.code),
    status: asOrderStatus(record.status),
    amountVnd: asNumber(record.amountVnd),
    courseId: asNumber(record.courseId),
    courseTitle: asString(record.courseTitle),
    userEmail: asString(record.userEmail),
    userDisplayName: asString(record.userDisplayName),
    createdAt: asString(record.createdAt),
    expiresAt: asString(record.expiresAt),
    paidAt: asNullableString(record.paidAt),
    needsRefund: asBoolean(record.needsRefund),
  }
}

// "Học miễn phí": bấm nhiều lần cũng chỉ có một ghi danh. Phản hồi 204 không có nội dung.
export async function enrollFree(courseSlug: string): Promise<void> {
  await apiRequest('POST', `/api/courses/${encodeURIComponent(courseSlug)}/enroll`)
}

export async function fetchMyCourses(): Promise<MyCourse[]> {
  return asList(await apiRequest('GET', '/api/me/courses'), parseMyCourse)
}

// Đang có đơn chờ cho khóa này thì máy chủ trả lại đơn đó.
export async function createOrder(courseId: number): Promise<Order> {
  return parseOrder(await apiRequest('POST', '/api/orders', { courseId }))
}

export async function fetchMyOrders(): Promise<Order[]> {
  return asList(await apiRequest('GET', '/api/orders'), parseOrder)
}

export async function fetchOrder(code: string): Promise<Order> {
  return parseOrder(await apiRequest('GET', `/api/orders/${encodeURIComponent(code)}`))
}

// Cổng VNPay sandbox có đang bật không (cần mã cửa hàng ở máy chủ). Tắt thì giao diện ẩn nút.
export async function fetchPaymentOptions(): Promise<{ vnpay: boolean }> {
  return { vnpay: asBoolean(asRecord(await apiRequest('GET', '/api/payments/options')).vnpay) }
}

// Đường dẫn trang trả tiền của VNPay cho đơn đang chờ. Chỉ nhận https: đường dẫn lạ không được đưa người dùng đi.
export async function startVnPay(code: string): Promise<string> {
  const url = asString(asRecord(await apiRequest('POST', `/api/orders/${encodeURIComponent(code)}/vnpay`)).url)
  if (!url.startsWith('https://')) throw new Error(BAD_SHAPE)
  return url
}

export async function fetchAdminOrders(filter: AdminOrderFilter, page: number): Promise<AdminOrderPage> {
  const params = new URLSearchParams({ page: String(page), size: String(ADMIN_PAGE_SIZE) })
  if (filter.status) params.set('status', filter.status)
  if (filter.q) params.set('q', filter.q)
  if (filter.needsRefund) params.set('needsRefund', 'true')
  const record = asRecord(await apiRequest('GET', `/api/admin/orders?${params}`))
  return {
    items: asList(record.items, parseAdminOrder),
    page: asNumber(record.page),
    size: asNumber(record.size),
    totalItems: asNumber(record.totalItems),
  }
}

// Admin đã thấy tiền trong sao kê. Số tiền lấy từ đơn ở máy chủ.
export async function confirmOrder(id: number, reference: string): Promise<AdminOrder> {
  return parseAdminOrder(await apiRequest('POST', `/api/admin/orders/${id}/confirm`, { reference }))
}

// Admin đã chuyển tiền trả lại người mua; reference là mã giao dịch đó.
export async function refundOrder(id: number, reference: string): Promise<AdminOrder> {
  return parseAdminOrder(await apiRequest('POST', `/api/admin/orders/${id}/refund`, { reference }))
}
