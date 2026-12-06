import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import AdminGate from '../AdminGate'
import { DANGER, PRIMARY, SECONDARY } from '../buttons'
import { formatVnd } from '../courseLabels'
import { errorMessages } from '../formErrors'
import { ErrorAlert } from '../FormParts'
import LoadError from '../LoadError'
import {
  confirmOrder,
  fetchAdminOrders,
  refundOrder,
  type AdminOrder,
  type AdminOrderFilter,
  type OrderStatus,
} from '../orderApi'
import { formatDateTime, ORDER_STATUSES, ORDER_STATUS_LABELS } from '../orderLabels'
import { useLoad } from '../useLoad'

const PATH = '/quan-tri/don-hang'

// Chỉ nhận số nguyên không âm; chữ, số âm hay số thập phân coi như trang 0.
function parsePage(raw: string | null): number {
  return raw !== null && /^\d{1,6}$/.test(raw) ? Number(raw) : 0
}

// Giá trị lạ trên địa chỉ trang thì bỏ qua, không gửi lên máy chủ.
function readFilter(params: URLSearchParams): AdminOrderFilter {
  const filter: AdminOrderFilter = {}
  const status = ORDER_STATUSES.find((value) => value === params.get('trangThai'))
  if (status) filter.status = status
  const q = (params.get('q') ?? '').trim()
  if (q !== '') filter.q = q
  if (params.get('canHoan') === '1') filter.needsRefund = true
  return filter
}

function href(filter: AdminOrderFilter, page: number): string {
  const params = new URLSearchParams()
  if (filter.status) params.set('trangThai', filter.status)
  if (filter.q) params.set('q', filter.q)
  if (filter.needsRefund) params.set('canHoan', '1')
  if (page > 0) params.set('page', String(page))
  const search = params.toString()
  return search === '' ? PATH : `${PATH}?${search}`
}

function FilterForm({ initial }: { initial: AdminOrderFilter }) {
  const navigate = useNavigate()
  const [status, setStatus] = useState<string>(initial.status ?? '')
  const [q, setQ] = useState(initial.q ?? '')
  const [needsRefund, setNeedsRefund] = useState(initial.needsRefund ?? false)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const filter: AdminOrderFilter = { q: q.trim(), needsRefund }
    if (status !== '') filter.status = status as OrderStatus
    navigate(href(filter, 0))
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="mt-6 flex flex-wrap items-end gap-4">
      <div>
        <label htmlFor="order-status" className="block text-sm font-semibold">
          Trạng thái
        </label>
        <select id="order-status" value={status} onChange={(event) => setStatus(event.target.value)} className="field mt-1">
          <option value="">Tất cả</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {ORDER_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label htmlFor="order-search" className="block text-sm font-semibold">
          Mã đơn hoặc email
        </label>
        <input
          id="order-search"
          type="search"
          value={q}
          maxLength={100}
          onChange={(event) => setQ(event.target.value)}
          className="field mt-1"
        />
      </div>
      <label className="flex items-center gap-2 py-2 text-sm font-medium">
        <input type="checkbox" checked={needsRefund} onChange={(event) => setNeedsRefund(event.target.checked)} />
        Chỉ đơn cần hoàn tiền
      </label>
      <button type="submit" className={PRIMARY}>
        Lọc
      </button>
    </form>
  )
}

// Hoàn tiền: Admin tự chuyển trả rồi ghi lại ở đây, hệ thống không gọi ngân hàng.
function Refund({ order, onRefunded }: { order: AdminOrder; onRefunded: () => void }) {
  const [open, setOpen] = useState(false)
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])
  const inputId = `refund-${order.id}`

  async function submit(event: FormEvent) {
    event.preventDefault()
    const value = reference.trim()
    if (busy || value === '') return
    setBusy(true)
    setMessages([])
    try {
      await refundOrder(order.id, value)
      onRefunded()
    } catch (error) {
      setMessages(errorMessages(error, 'Không hoàn tiền được đơn. Hãy thử lại.'))
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        aria-label={`Hoàn tiền đơn ${order.code}`}
        onClick={() => setOpen(true)}
        className={`${SECONDARY} mt-3`}
      >
        Hoàn tiền
      </button>
    )
  }
  return (
    <form onSubmit={submit} className="mt-3 rounded-lg border border-line bg-paper p-3">
      <p className="text-sm">
        Chỉ bấm sau khi đã chuyển trả {formatVnd(order.amountVnd)} cho người mua. Quyền học khóa này sẽ bị thu hồi nếu
        họ không còn đơn đã trả nào khác của khóa; tiến độ học được giữ lại.
      </p>
      <label htmlFor={inputId} className="mt-3 block text-sm font-semibold">
        Mã giao dịch hoàn tiền
      </label>
      <input
        id={inputId}
        value={reference}
        maxLength={100}
        onChange={(event) => setReference(event.target.value)}
        className="field mt-1"
      />
      <div className="mt-3 flex gap-3">
        <button type="submit" disabled={busy || reference.trim() === ''} className={`${DANGER} btn-sm`}>
          Đã trả lại tiền
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setOpen(false)
            setMessages([])
          }}
          className={SECONDARY}
        >
          Hủy
        </button>
      </div>
      {messages.length > 0 && (
        <div className="mt-3">
          <ErrorAlert messages={messages} />
        </div>
      )}
    </form>
  )
}

function OrderRow({ initial, onRefunded }: { initial: AdminOrder; onRefunded: () => void }) {
  const [order, setOrder] = useState(initial)
  const [confirming, setConfirming] = useState(false)
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])
  // Đơn đã hết hạn vẫn nhận tiền về muộn (D40).
  const confirmable = order.status === 'PENDING_PAYMENT' || order.status === 'EXPIRED'
  const inputId = `reference-${order.id}`

  async function submit(event: FormEvent) {
    event.preventDefault()
    const value = reference.trim()
    if (busy || value === '') return
    setBusy(true)
    setMessages([])
    try {
      setOrder(await confirmOrder(order.id, value))
      setConfirming(false)
      setReference('')
    } catch (error) {
      setMessages(errorMessages(error, 'Không xác nhận được đơn. Hãy thử lại.'))
    }
    setBusy(false)
  }

  return (
    <li className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-mono font-semibold">{order.code}</span>
        <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium">
          {ORDER_STATUS_LABELS[order.status]}
        </span>
        {order.needsRefund && (
          <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-semibold text-danger">
            Cần hoàn tiền
          </span>
        )}
        <span className="ml-auto font-bold tabular-nums">{formatVnd(order.amountVnd)}</span>
      </div>
      <p className="mt-1">{order.courseTitle}</p>
      <p className="mt-1 break-all text-sm text-muted">{`${order.userDisplayName} · ${order.userEmail}`}</p>
      <p className="mt-1 text-sm text-muted">
        Tạo lúc {formatDateTime(order.createdAt)}
        {order.paidAt && ` · Trả lúc ${formatDateTime(order.paidAt)}`}
      </p>

      {confirmable && !confirming && (
        <button
          type="button"
          aria-label={`Xác nhận tiền đơn ${order.code}`}
          onClick={() => setConfirming(true)}
          className={`${SECONDARY} mt-3`}
        >
          Xác nhận đã nhận tiền
        </button>
      )}
      {confirmable && confirming && (
        <form onSubmit={submit} className="mt-3 rounded-lg border border-line bg-paper p-3">
          <p className="text-sm">
            Chỉ xác nhận khi sao kê có đúng {formatVnd(order.amountVnd)} với nội dung chứa mã đơn. Việc này mở khóa học
            cho người mua.
          </p>
          <label htmlFor={inputId} className="mt-3 block text-sm font-semibold">
            Mã giao dịch trên sao kê
          </label>
          <input
            id={inputId}
            value={reference}
            maxLength={100}
            onChange={(event) => setReference(event.target.value)}
            className="field mt-1"
          />
          <div className="mt-3 flex gap-3">
            <button type="submit" disabled={busy || reference.trim() === ''} className={`${PRIMARY} btn-sm`}>
              Đã nhận đủ tiền
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirming(false)
                setMessages([])
              }}
              className={SECONDARY}
            >
              Hủy
            </button>
          </div>
        </form>
      )}
      {order.status === 'PAID' && <Refund order={order} onRefunded={onRefunded} />}
      {messages.length > 0 && (
        <div className="mt-3">
          <ErrorAlert messages={messages} />
        </div>
      )}
    </li>
  )
}

function OrderList({ filter, page }: { filter: AdminOrderFilter; page: number }) {
  const { state, reload } = useLoad(() => fetchAdminOrders(filter, page), href(filter, page))

  if (state.kind === 'loading') {
    return <p className="mt-6 text-muted">Đang tải...</p>
  }
  if (state.kind === 'error') {
    return <LoadError message="Không tải được danh sách đơn hàng." onRetry={reload} />
  }
  const result = state.data
  if (result.items.length === 0) {
    return (
      <div className="mt-6">
        <p className="text-lg">Không có đơn hàng phù hợp.</p>
        {page > 0 && (
          <Link to={href(filter, 0)} className={`${SECONDARY} mt-3`}>
            Về trang đầu
          </Link>
        )}
      </div>
    )
  }
  const totalPages = Math.ceil(result.totalItems / result.size)
  return (
    <>
      <p className="mt-6 text-muted">{`Tìm thấy ${result.totalItems} đơn hàng`}</p>
      <ul className="mt-4 space-y-3">
        {/* Hoàn một đơn có thể làm đơn khác hết "cần hoàn" (L1), nên tải lại cả danh sách từ máy chủ. */}
        {result.items.map((order) => (
          <OrderRow key={order.id} initial={order} onRefunded={reload} />
        ))}
      </ul>
      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex items-center gap-4">
          {result.page > 0 && (
            <Link to={href(filter, result.page - 1)} className={SECONDARY}>
              Trang trước
            </Link>
          )}
          <span>{`Trang ${result.page + 1} / ${totalPages}`}</span>
          {result.page + 1 < totalPages && (
            <Link to={href(filter, result.page + 1)} className={SECONDARY}>
              Trang sau
            </Link>
          )}
        </nav>
      )}
    </>
  )
}

export default function AdminOrdersPage() {
  const [params] = useSearchParams()
  const filter = readFilter(params)
  const page = parsePage(params.get('page'))

  return (
    <AdminGate>
      <h1 className="text-4xl font-bold leading-tight tracking-tight">Đơn hàng</h1>
      {/* key theo bộ lọc để các ô nhập đồng bộ lại khi địa chỉ trang đổi */}
      <FilterForm key={href(filter, 0)} initial={filter} />
      <OrderList filter={filter} page={page} />
    </AdminGate>
  )
}
