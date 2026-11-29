import { Link } from 'react-router'
import { formatVnd } from '../courseLabels'
import LoadError from '../LoadError'
import LoginGate from '../LoginGate'
import { fetchMyOrders } from '../orderApi'
import { formatDateTime, ORDER_STATUS_LABELS } from '../orderLabels'
import { useLoad } from '../useLoad'

function OrderList() {
  const { state, reload } = useLoad(fetchMyOrders, 'my-orders')

  if (state.kind === 'loading') {
    return <p className="mt-6 text-muted">Đang tải...</p>
  }
  if (state.kind === 'error') {
    return <LoadError message="Không tải được đơn hàng." onRetry={reload} />
  }
  if (state.data.length === 0) {
    return <p className="mt-6 text-lg">Bạn chưa có đơn hàng nào.</p>
  }
  return (
    <ul className="mt-6 space-y-3">
      {state.data.map((order) => (
        <li key={order.code} className="rounded-xl border border-line bg-surface p-4 shadow-card">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to={`/don-hang/${encodeURIComponent(order.code)}`} className="link font-semibold">
              Đơn {order.code}
            </Link>
            <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium">
              {ORDER_STATUS_LABELS[order.status]}
            </span>
            <span className="ml-auto font-bold tabular-nums">{formatVnd(order.amountVnd)}</span>
          </div>
          <p className="mt-1">{order.courseTitle}</p>
          <p className="mt-1 text-sm text-muted">Tạo lúc {formatDateTime(order.createdAt)}</p>
        </li>
      ))}
    </ul>
  )
}

export default function MyOrdersPage() {
  return (
    <LoginGate>
      <h1 className="text-4xl font-bold leading-tight tracking-tight">Đơn hàng của tôi</h1>
      <OrderList />
    </LoginGate>
  )
}
