import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { PRIMARY, SECONDARY } from '../buttons'
import { useCart } from '../cartStore'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import CourseCover from '../CourseCover'
import { formatVnd } from '../courseLabels'
import { errorMessages } from '../formErrors'
import { ErrorAlert } from '../FormParts'
import LoadError from '../LoadError'
import { createOrder, fetchMyCourses, type Order } from '../orderApi'
import PageBanner from '../PageBanner'
import { useAuth } from '../useAuth'
import { useLoad } from '../useLoad'

type Line = { id: number; course: CatalogCourse | null; problem: string | null }

// Vì sao một khóa trong giỏ không đặt mua được; null là đặt được.
function problemOf(course: CatalogCourse | undefined, owned: boolean): string | null {
  if (!course) return 'Khóa này không còn bán.'
  if (owned) return 'Bạn đã có quyền học khóa này.'
  if (course.accessType === 'FREE') return 'Khóa miễn phí, không cần mua.'
  return course.tuitionVnd > 0 ? null : 'Khóa học chưa mở bán.'
}

function CartContent() {
  const cart = useCart()
  const navigate = useNavigate()
  const { state: auth } = useAuth()
  const signedIn = auth.status === 'authenticated'
  const { state, reload } = useLoad(
    async () => {
      const [catalog, mine] = await Promise.all([fetchCatalog(), signedIn ? fetchMyCourses() : Promise.resolve([])])
      return { catalog, owned: new Set(mine.map((course) => course.courseId)) }
    },
    signedIn ? 'mine' : 'guest',
  )
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])
  const [created, setCreated] = useState(0)

  if (cart.ids.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-line bg-surface p-8 text-center shadow-card">
        <p className="text-lg">Giỏ hàng đang trống.</p>
        {created > 0 && (
          <Link to="/don-hang" className={`${SECONDARY} mt-4`}>
            Xem {created} đơn vừa tạo
          </Link>
        )}
        <div>
          <Link to="/danh-sach-khoa-hoc" className={`${PRIMARY} mt-4`}>
            Xem khóa học
          </Link>
        </div>
      </div>
    )
  }
  if (state.kind === 'loading') return <p className="mt-8 text-muted">Đang tải giỏ hàng...</p>
  if (state.kind === 'error') return <LoadError message="Không tải được giỏ hàng." onRetry={reload} />

  const { catalog, owned } = state.data
  const lines: Line[] = cart.ids.map((id) => {
    const course = catalog.find((item) => item.id === id)
    return { id, course: course ?? null, problem: problemOf(course, owned.has(id)) }
  })
  const buyable = lines.flatMap((line) => (line.course && line.problem === null ? [line.course] : []))
  const total = buyable.reduce((sum, course) => sum + course.tuitionVnd, 0)

  // Mỗi khóa một đơn, tạo lần lượt. Khóa nào lỗi thì ở lại giỏ.
  async function checkout() {
    if (busy) return
    setBusy(true)
    setMessages([])
    const orders: Order[] = []
    const done: number[] = []
    const failures: string[] = []
    for (const course of buyable) {
      try {
        orders.push(await createOrder(course.id))
        done.push(course.id)
      } catch (error) {
        failures.push(`${course.title}: ${errorMessages(error, 'Không tạo được đơn hàng.').join(' ')}`)
      }
    }
    cart.remove(...done)
    if (failures.length === 0) {
      if (orders.length === 1) navigate(`/don-hang/${encodeURIComponent(orders[0].code)}`)
      else navigate('/don-hang', { state: { created: orders.length } })
      return
    }
    setCreated(orders.length)
    setMessages(failures)
    setBusy(false)
  }

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
      <ul className="space-y-3">
        {lines.map((line) => {
          const title = line.course?.title ?? 'khóa'
          return (
            <li key={line.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-surface p-3 shadow-card">
              {line.course && (
                <CourseCover slug={line.course.slug} coverImageUrl={line.course.coverImageUrl} className="w-32 shrink-0 rounded-lg" />
              )}
              <div className="min-w-0 flex-1">
                {line.course && (
                  <Link to={`/khoa-hoc/${encodeURIComponent(line.course.slug)}`} className="font-semibold hover:text-accent">
                    {line.course.title}
                  </Link>
                )}
                {line.problem && <p className="text-sm text-warn">{line.problem}</p>}
              </div>
              {line.course && line.problem === null && (
                <span className="text-lg font-bold tabular-nums text-highlight">{formatVnd(line.course.tuitionVnd)}</span>
              )}
              <button type="button" aria-label={`Bỏ ${title} khỏi giỏ`} disabled={busy} onClick={() => cart.remove(line.id)} className={SECONDARY}>
                Bỏ
              </button>
            </li>
          )
        })}
      </ul>

      <aside aria-label="Tóm tắt giỏ hàng" className="space-y-3 rounded-xl border border-line bg-surface p-5 shadow-card lg:sticky lg:top-40">
        <p data-testid="tong-cong" className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">Tổng cộng</span>
          <span className="text-2xl font-bold tabular-nums text-highlight">{formatVnd(total)}</span>
        </p>
        {signedIn ? (
          <button type="button" disabled={busy || buyable.length === 0} onClick={checkout} className="btn btn-highlight w-full">
            Đặt mua {buyable.length} khóa
          </button>
        ) : (
          <Link to="/dang-nhap" state={{ from: '/gio-hang' }} className={`${PRIMARY} w-full`}>
            Đăng nhập để đặt mua
          </Link>
        )}
        <p className="text-sm text-muted">Mỗi khóa là một đơn riêng, chuyển khoản từng đơn theo mã của đơn đó.</p>
        <p className="text-sm text-muted">Môi trường thử nghiệm, không thu tiền thật.</p>
        <ErrorAlert messages={messages} />
        {messages.length > 0 && created > 0 && (
          <Link to="/don-hang" className={SECONDARY}>
            Xem {created} đơn vừa tạo
          </Link>
        )}
      </aside>
    </div>
  )
}

export default function CartPage() {
  const { state } = useAuth()
  return (
    <>
      <PageBanner title="Giỏ hàng" />
      {state.status === 'loading' ? <p className="mt-8 text-muted">Đang tải...</p> : <CartContent />}
    </>
  )
}
