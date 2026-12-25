import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { headingId } from '../headingId'
import { BookIcon, CartIcon, CheckIcon, InfoIcon, QrIcon } from '../icons'
import LoadError from '../LoadError'
import MarkdownContent from '../MarkdownContent'
import PageBanner from '../PageBanner'
import { fetchSitePage } from '../siteApi'
import SiteSection from '../SiteSection'
import { splitPage } from '../splitPage'
import { useLoad } from '../useLoad'

const PAYMENT_STEPS = [
  { title: 'Chọn khóa học', text: 'Xem đề cương và học phí ở trang khóa.', Icon: BookIcon },
  { title: 'Đặt mua', text: 'Đăng nhập rồi bấm "Mua khóa học".', Icon: CartIcon },
  { title: 'Chuyển khoản', text: 'Quét mã VietQR, ghi đúng mã đơn.', Icon: QrIcon },
  { title: 'Vào học', text: 'Quản trị viên xác nhận là khóa mở.', Icon: CheckIcon },
]

// Phần riêng của từng trang: câu dẫn ở dải tiêu đề và liên kết sang trang hỗ trợ còn lại.
const PAGES: Record<string, { subtitle: string; next: { to: string; label: string } }> = {
  'huong-dan-thanh-toan': {
    subtitle: 'Từ chọn khóa đến vào học: mua khóa trả phí bằng chuyển khoản VietQR.',
    next: { to: '/lien-he', label: 'Xem trang liên hệ' },
  },
  'lien-he': {
    subtitle: 'Thông tin trung tâm, giờ làm việc và cách gửi góp ý.',
    next: { to: '/huong-dan-thanh-toan', label: 'Xem hướng dẫn thanh toán' },
  },
}

function PaymentSteps() {
  return (
    <ol aria-label="Quy trình mua khóa học" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {PAYMENT_STEPS.map(({ title, text, Icon }, index) => (
        <li key={title} className="rounded-xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
              <Icon />
            </span>
            <span aria-hidden="true" className="text-3xl font-extrabold text-accent">
              {index + 1}
            </span>
          </div>
          <p className="mt-3 font-semibold">{title}</p>
          <p className="mt-1 text-sm text-muted">{text}</p>
        </li>
      ))}
    </ol>
  )
}

export default function SitePage({ slug }: { slug: string }) {
  const { pathname, hash } = useLocation()
  const { state, reload } = useLoad(() => fetchSitePage(slug), slug)

  // Nội dung tải sau khi trang mở nên trình duyệt không tự cuộn tới #mục.
  useEffect(() => {
    if (state.kind === 'ok' && hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [state.kind, hash])

  if (state.kind === 'loading') return <p className="text-muted">Đang tải...</p>
  if (state.kind === 'error') return <LoadError message="Không tải được trang." onRetry={reload} />

  const page = state.data
  const extra = PAGES[slug]
  const { intro, sections } = splitPage(page.contentMd)
  return (
    <>
      <PageBanner title={page.title} subtitle={extra?.subtitle} />
      {slug === 'huong-dan-thanh-toan' && <PaymentSteps />}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="Mục lục" className="rounded-xl border border-line bg-surface p-4 shadow-card lg:sticky lg:top-40">
          <p className="eyebrow">Trên trang này</p>
          <ul className="mt-2 space-y-1">
            {sections.map(({ title }) => (
              <li key={title}>
                <Link to={`${pathname}#${headingId(title)}`} className="block rounded-md px-2 py-1.5 text-sm hover:bg-sunken hover:text-accent">
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-5">
          {intro && (
            <div className="flex gap-3 rounded-xl border border-line bg-accent-soft p-5">
              <span aria-hidden="true" className="mt-0.5 text-accent">
                <InfoIcon />
              </span>
              <div className="min-w-0 [&>p:first-child]:mt-0">
                <MarkdownContent source={intro} />
              </div>
            </div>
          )}
          {sections.map((section) => (
            <SiteSection key={section.title} {...section} />
          ))}
          {extra && (
            <div className="rounded-xl border border-line bg-accent-soft px-6 py-7 sm:flex sm:items-center sm:justify-between sm:gap-6">
              <p className="text-lg font-bold">Sẵn sàng bắt đầu học?</p>
              <div className="mt-4 flex flex-wrap gap-3 sm:mt-0">
                <Link to="/danh-sach-khoa-hoc" className="btn btn-primary">
                  Xem khóa học
                </Link>
                <Link to={extra.next.to} className="btn btn-secondary">
                  {extra.next.label}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
