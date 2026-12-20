import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PRIMARY, SECONDARY } from '../buttons'
import { ApiError } from '../client'
import { formatVnd } from '../courseLabels'
import LoadError from '../LoadError'
import LoginGate from '../LoginGate'
import { redirectTo } from '../navigation'
import { fetchOrder, fetchPaymentOptions, startVnPay, type Order, type TransferInstructions } from '../orderApi'
import { formatDateTime } from '../orderLabels'
import TransferQr from '../TransferQr'
import { useLoad } from '../useLoad'

// Chỉ hiện khi máy chủ báo cổng VNPay sandbox đang bật. Không lấy được thông tin này thì coi như tắt: chuyển khoản vẫn dùng được.
function VnPayButton({ code }: { code: string }) {
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchPaymentOptions()
      .then((options) => {
        if (!cancelled) setEnabled(options.vnpay)
      })
      .catch(() => {
        if (!cancelled) setEnabled(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!enabled) return null

  async function pay() {
    setBusy(true)
    setFailed(false)
    try {
      redirectTo(await startVnPay(code))
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <div className="mt-5">
      <button type="button" onClick={pay} disabled={busy} className={SECONDARY}>
        Thanh toán thử qua VNPay
      </button>
      <p className="mt-2 text-sm text-muted">Trang thanh toán thử nghiệm của VNPay (sandbox), không trừ tiền thật.</p>
      {failed && (
        <p role="alert" className="mt-2 font-semibold text-danger">
          Chưa mở được trang thanh toán. Hãy thử lại hoặc chuyển khoản.
        </p>
      )}
    </div>
  )
}

function Transfer({ code, transfer, expiresAt, onReload }: { code: string; transfer: TransferInstructions; expiresAt: string; onReload: () => void }) {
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
      <VnPayButton code={code} />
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
    <div className="mx-auto max-w-3xl">
      <Link to="/don-hang" className={SECONDARY}>
        <span aria-hidden="true">← </span>Đơn hàng của tôi
      </Link>
      <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {pending ? `Thanh toán đơn ${order.code}` : `Đơn hàng ${order.code}`}
      </h1>
      <p className="mt-2 text-lg text-muted">{order.courseTitle}</p>
      {pending && order.transfer ? (
        <Transfer code={order.code} transfer={order.transfer} expiresAt={order.expiresAt} onReload={reload} />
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
