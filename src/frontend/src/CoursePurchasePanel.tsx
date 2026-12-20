import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { PRIMARY, SECONDARY } from './buttons'
import { useCart } from './cartStore'
import type { CatalogCourse } from './catalogApi'
import { formatVnd } from './courseLabels'
import { errorMessages } from './formErrors'
import { ErrorAlert } from './FormParts'
import GoogleSignIn from './GoogleSignIn'
import { createOrder, enrollFree, type MyCourse } from './orderApi'
import { useAuth } from './useAuth'
import type { LoadState } from './useLoad'

const MUTED = 'text-sm text-muted'

type Props = {
  course: CatalogCourse
  myCourses: LoadState<MyCourse[] | null>
  // Tải lại danh sách ghi danh khi lần trước lỗi.
  onRetry: () => void
  // Gọi sau khi "Học miễn phí" thành công để trang tải lại ghi danh và tiến độ.
  onEnrolled: () => void
}

// Chỉ ghi những điều ứng dụng thật sự làm được; khóa chưa có bài thì không nêu số bài.
function benefits(course: CatalogCourse): string[] {
  return [
    course.lessonCount > 0 ? `${course.lessonCount} bài học đọc trực tuyến` : 'Bài học đọc trực tuyến khi được đăng',
    'Lưu tiến độ, bấm "Học tiếp" để vào bài đang dở',
    'Đọc được trên điện thoại và máy tính',
  ]
}

function priceLabel(course: CatalogCourse): string {
  if (course.accessType === 'FREE') return 'Miễn phí'
  return course.tuitionVnd > 0 ? formatVnd(course.tuitionVnd) : 'Học phí đang cập nhật'
}

// Khung giá và nút ghi danh ở trang khóa. Nút chỉ để tiện dùng: quyền học, giá và việc mở bán do máy chủ kiểm.
export default function CoursePurchasePanel({ course, myCourses, onRetry, onEnrolled }: Props) {
  const { state: auth } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])
  const cart = useCart()

  if (auth.status === 'loading') return null

  const free = course.accessType === 'FREE'
  const forSale = free || course.tuitionVnd > 0
  const notForSale = <p className={MUTED}>Khóa học chưa mở bán.</p>
  // Chỉ khóa trả phí đang bán mới bỏ giỏ được; thêm vào giỏ không cần đăng nhập.
  const cartButton =
    !free && forSale ? (
      cart.has(course.id) ? (
        <Link to="/gio-hang" className={`${SECONDARY} w-full`}>
          Đã có trong giỏ hàng
        </Link>
      ) : (
        <button type="button" onClick={() => cart.add(course.id)} className={`${SECONDARY} w-full`}>
          Thêm vào giỏ
        </button>
      )
    ) : null

  async function run(action: () => Promise<void>, fallback: string) {
    if (busy) return
    setBusy(true)
    setMessages([])
    try {
      await action()
    } catch (error) {
      setMessages(errorMessages(error, fallback))
    }
    setBusy(false)
  }

  function join() {
    return run(async () => {
      await enrollFree(course.slug)
      onEnrolled()
    }, 'Không ghi danh được. Hãy thử lại.')
  }

  function buy() {
    return run(async () => {
      const order = await createOrder(course.id)
      navigate(`/don-hang/${encodeURIComponent(order.code)}`)
    }, 'Không tạo được đơn hàng. Hãy thử lại.')
  }

  let body: ReactNode
  if (auth.status === 'anonymous') {
    body = forSale ? (
      <>
        <Link
          to="/dang-nhap"
          state={{ from: `/khoa-hoc/${encodeURIComponent(course.slug)}` }}
          className={`${PRIMARY} w-full`}
        >
          {free ? 'Đăng nhập để học miễn phí' : 'Đăng nhập để mua'}
        </Link>
        {cartButton}
        <GoogleSignIn label="Đăng ký nhanh bằng Google" />
      </>
    ) : (
      notForSale
    )
  } else if (myCourses.kind === 'loading') {
    body = <p className={MUTED}>Đang kiểm tra ghi danh...</p>
  } else if (myCourses.kind === 'error') {
    body = (
      <>
        <p className={MUTED}>Không kiểm tra được ghi danh của bạn.</p>
        <button type="button" onClick={onRetry} className={SECONDARY}>
          Thử lại
        </button>
      </>
    )
  } else if (myCourses.data?.some((mine) => mine.courseId === course.id)) {
    body = (
      <p>
        <span aria-hidden="true">✓ </span>Đã có trong{' '}
        <Link to="/khoa-hoc-cua-toi" className="link font-semibold">
          Khóa học của tôi
        </Link>
      </p>
    )
  } else if (!forSale) {
    body = notForSale
  } else if (free) {
    body = (
      <button type="button" disabled={busy} onClick={join} className={`${PRIMARY} w-full`}>
        Học miễn phí
      </button>
    )
  } else {
    body = (
      <>
        <button type="button" disabled={busy} onClick={buy} className={`${PRIMARY} w-full`}>
          Mua khóa học
        </button>
        {cartButton}
        <p className={MUTED}>Thanh toán thử nghiệm bằng chuyển khoản, không thu tiền thật.</p>
      </>
    )
  }

  return (
    <section aria-label="Ghi danh khóa học" className="space-y-3 rounded-xl border border-line bg-surface p-5 shadow-card">
      <p className={`text-3xl font-extrabold tabular-nums ${free ? 'text-success' : forSale ? 'text-highlight' : 'text-muted'}`}>
        {priceLabel(course)}
      </p>
      {body}
      <ErrorAlert messages={messages} />
      <ul aria-label="Bạn nhận được" className="space-y-1.5 border-t border-line pt-3 text-sm text-muted">
        {benefits(course).map((benefit) => (
          <li key={benefit} className="flex gap-2">
            <span aria-hidden="true" className="font-bold text-success">
              ✓
            </span>
            <span>{benefit}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
