import { Link, useParams } from 'react-router'
import { PRIMARY, SECONDARY } from '../buttons'
import { ApiError } from '../client'
import { formatVnd } from '../courseLabels'
import LoadError from '../LoadError'
import LoginGate from '../LoginGate'
import { fetchOrder, type Order, type TransferInstructions } from '../orderApi'
import { formatDateTime } from '../orderLabels'
import TransferQr from '../TransferQr'
import { useLoad } from '../useLoad'

function Transfer({ transfer, expiresAt, onReload }: { transfer: TransferInstructions; expiresAt: string; onReload: () => void }) {
  const rows: [string, string][] = [
    ['Ngân hàng', transfer.bankName],
    ['Số tài khoản', transfer.accountNumber],
    ['Chủ tài khoản', transfer.accountName],
    ['Số tiền', formatVnd(transfer.amountVnd)],
    ['Nội dung chuyển khoản', transfer.content],
  ]
  return (
    <>
      <div className="mt-6 flex flex-wrap items-start gap-8 rounded-xl border border-line bg-surface p-5 shadow-card">
        <TransferQr payload={transfer.qrPayload} />
        <dl className="grid min-w-[min(100%,16rem)] flex-1 gap-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="break-words text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="mt-4 text-muted">
        Ghi đúng nội dung chuyển khoản để quản trị viên đối chiếu sao kê rồi xác nhận. Đơn hết hạn lúc{' '}
        {formatDateTime(expiresAt)}.
      </p>
      <div className="mt-4 rounded-lg border border-warn/50 bg-sunken px-4 py-3">
        <p className="font-semibold">Đồ án sinh viên, môi trường thử nghiệm, không thu tiền thật.</p>
        <p className="mt-1 text-sm">Đừng chuyển tiền thật: tài khoản trên chỉ dùng để thử nghiệm.</p>
      </div>
      <button type="button" onClick={onReload} className={`${PRIMARY} mt-5`}>
        Kiểm tra lại trạng thái
      </button>
    </>
  )
}

// Đơn không còn chờ thanh toán: một câu trạng thái và việc làm tiếp theo.
function Outcome({ order }: { order: Order }) {
  const coursePath = `/khoa-hoc/${encodeURIComponent(order.courseSlug)}`
  return (
    <>
      <p role="status" className="mt-6 rounded-lg border border-line bg-surface px-4 py-3 text-lg font-semibold shadow-card">
        {order.status === 'PAID' && `Đã thanh toán ${formatVnd(order.amountVnd)}. Khóa học đã mở cho bạn.`}
        {order.status === 'EXPIRED' &&
          'Đơn đã hết hạn. Nếu bạn đã chuyển khoản trước đó, quản trị viên vẫn xác nhận được.'}
        {order.status === 'REFUNDED' && 'Đã hoàn tiền cho đơn này.'}
      </p>
      {order.status === 'PAID' && (
        <Link to={coursePath} className={`${PRIMARY} mt-5`}>
          Vào học
        </Link>
      )}
      {order.status === 'EXPIRED' && (
        <Link to={coursePath} className={`${SECONDARY} mt-5`}>
          Tạo đơn mới ở trang khóa
        </Link>
      )}
    </>
  )
}

function OrderDetail({ code }: { code: string }) {
  const { state, reload } = useLoad(() => fetchOrder(code), code)

  if (state.kind === 'loading') {
    return <p className="text-muted">Đang tải đơn hàng...</p>
  }
  if (state.kind === 'error') {
    if (state.error instanceof ApiError && state.error.status === 404) {
      return (
        <>
          <h1 className="text-4xl font-bold tracking-tight">Không tìm thấy đơn hàng</h1>
          <Link to="/don-hang" className={`${SECONDARY} mt-6`}>
            Đơn hàng của tôi
          </Link>
        </>
      )
    }
    return <LoadError message="Không tải được đơn hàng." onRetry={reload} />
  }

  const order = state.data
  const pending = order.status === 'PENDING_PAYMENT'
  return (
    <div className="max-w-3xl">
      <Link to="/don-hang" className={SECONDARY}>
        <span aria-hidden="true">← </span>Đơn hàng của tôi
      </Link>
      <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {pending ? `Thanh toán đơn ${order.code}` : `Đơn hàng ${order.code}`}
      </h1>
      <p className="mt-2 text-lg text-muted">{order.courseTitle}</p>
      {pending && order.transfer ? (
        <Transfer transfer={order.transfer} expiresAt={order.expiresAt} onReload={reload} />
      ) : (
        <Outcome order={order} />
      )}
    </div>
  )
}

export default function OrderPage() {
  const { orderCode = '' } = useParams()
  return (
    <LoginGate>
      <OrderDetail code={orderCode} />
    </LoginGate>
  )
}
