import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { fetchCatalog, type CatalogCourse, type Category } from '../catalogApi'
import CourseCard from '../CourseCard'
import HeroArt from '../HeroArt'
import { CategoryTiles, LatestNews, LearningSteps } from '../HomeSections'
import LoadError from '../LoadError'
import SearchForm from '../SearchForm'
import SectionHeading from '../SectionHeading'
import { useAuth } from '../useAuth'
import { useLoad } from '../useLoad'
import { useMyProgress } from '../useMyProgress'
import { HelpIcon } from '../icons'

type Status = 'loading' | 'error' | 'ok'

// Trang chủ chỉ giới thiệu hai hàng thẻ; đầy đủ và bộ lọc ở trang danh sách.
const HOME_CARDS = 8

// Các nhóm đang có khóa, theo thứ tự xuất hiện trong danh sách (nhóm rỗng không cần nút).
function categoriesOf(courses: CatalogCourse[]): Category[] {
  return [...new Map(courses.map((course) => [course.category.id, course.category])).values()]
}

// Banner đầu trang, tràn hết chiều ngang: lời giới thiệu, hai nút, ô tìm bài, số liệu thật và hình minh họa.
function Hero({ courses }: { courses: CatalogCourse[] | null }) {
  return (
    <section className="full-bleed brand-surface -mt-8 py-8 sm:-mt-10 sm:py-10">
      <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">
            Trung tâm Tin học SPACE-X
          </p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Khóa học Tin học <span className="block text-[#ffb27a]">tại SPACE-X</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-on-brand-muted">
            Xem chương trình, học phí và thời lượng từng khóa. Học viên đọc học liệu trực tuyến và theo dõi tiến độ của
            mình.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/#khoa-hoc" className="btn btn-highlight">
              Xem khóa học
            </Link>
            <Link to="/danh-sach-khoa-hoc" className="btn btn-on-brand">
              Lọc theo nhu cầu
            </Link>
          </div>
          <section aria-labelledby="search-title" className="mt-5 max-w-xl">
            <h2 id="search-title" className="sr-only">
              Tìm bài học
            </h2>
            <SearchForm onBrand />
          </section>
          {courses && (
            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
              {[
                [`${courses.length} khóa học`, 'đang mở'],
                [`${categoriesOf(courses).length} nhóm chương trình`, 'chọn theo nhu cầu'],
                [`${courses.reduce((sum, course) => sum + course.lessonCount, 0)} bài học`, 'học liệu đã đăng'],
              ].map(([value, label]) => (
                // Đọc theo thứ tự thuật ngữ rồi định nghĩa (dt trước dd); flex-col-reverse đảo lại để số nổi bật ở trên.
                <div key={label} className="flex flex-col-reverse border-l-4 border-highlight pl-3">
                  <dt className="text-xs text-on-brand-muted">{label}</dt>
                  <dd className="whitespace-nowrap text-lg font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <HeroArt className="mx-auto hidden w-full max-w-lg lg:block" />
      </div>
    </section>
  )
}

function Courses({ courses, status, onReload }: { courses: CatalogCourse[] | null; status: Status; onReload: () => void }) {
  const progress = useMyProgress()
  // Tiến độ chỉ là phần phụ: chưa đăng nhập, đang tải hoặc lỗi thì thẻ khóa hiện như cũ, không báo lỗi.
  const mine = progress.state.kind === 'ok' ? (progress.state.data ?? []) : []
  // null là "Tất cả".
  const [selected, setSelected] = useState<Category | null>(null)
  // Khóa trả phí đứng trước (giống menu "Khóa học"); trong mỗi loại giữ thứ tự do Admin đặt.
  const shown = (courses ?? [])
    .filter((course) => selected === null || course.category.id === selected.id)
    .sort((a, b) => Number(a.accessType === 'FREE') - Number(b.accessType === 'FREE'))
  const listPath = selected ? `/danh-sach-khoa-hoc?nhom=${encodeURIComponent(selected.slug)}` : '/danh-sach-khoa-hoc'

  return (
    <section id="khoa-hoc" aria-labelledby="courses-title" className="mt-12 scroll-mt-24 sm:mt-16">
      <SectionHeading id="courses-title" title="Khóa học" subtitle="Chọn nhóm chương trình để xem các khóa đang mở." />
      {status === 'loading' && <p className="mt-4 text-muted">Đang tải danh sách khóa học...</p>}
      {status === 'error' && <LoadError message="Không tải được danh sách khóa học." onRetry={onReload} />}
      {status === 'ok' && courses?.length === 0 && <p className="mt-4 text-muted">Chưa có khóa học nào.</p>}
      {status === 'ok' && courses !== null && courses.length > 0 && (
        <>
          <div role="group" aria-label="Chọn nhóm chương trình" className="mt-7 flex flex-wrap justify-center gap-2.5">
            {[null, ...categoriesOf(courses)].map((category) => {
              const pressed = (selected?.id ?? null) === (category?.id ?? null)
              return (
                // Nút đang chọn được tô theo aria-pressed (index.css), đồng thời trình đọc màn hình biết nút nào đang bật.
                <button
                  key={category?.id ?? 0}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setSelected(category)}
                  className="btn btn-pill"
                >
                  {category?.name ?? 'Tất cả'}
                </button>
              )
            })}
          </div>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {shown.slice(0, HOME_CARDS).map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                heading="h3"
                mine={mine.find((p) => p.courseSlug === course.slug)}
              />
            ))}
          </ul>
          <p className="mt-8 text-center">
            <Link to={listPath} className="btn btn-primary">
              {shown.length > HOME_CARDS ? `Xem tất cả ${shown.length} khóa học` : 'Lọc và so sánh khóa học'}
            </Link>
          </p>
        </>
      )}
    </section>
  )
}

// Biểu tượng nét mảnh 24x24 cho ba ô; chỉ trang trí nên ẩn với trình đọc màn hình.
const FEATURES: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: 'Bài viết ngắn gọn',
    text: 'Mỗi bài có ví dụ, bảng và mã mẫu, đọc được trên điện thoại.',
    icon: <path d="M6 3h8l5 5v13H6z M14 3v5h5 M9 13h6 M9 17h6" />,
  },
  {
    title: 'Lưu tiến độ học',
    text: 'Đánh dấu bài đã hoàn thành, xem phần trăm của từng khóa và bấm Học tiếp để vào đúng bài đang dở.',
    icon: <path d="M4 20h16 M7 20v-7 M12 20V5 M17 20v-10" />,
  },
  {
    title: 'Tìm kiếm toàn bộ bài',
    text: 'Gõ từ khóa ở ô tìm kiếm, gợi ý hiện ngay trong lúc bạn gõ.',
    icon: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l4 4" />,
  },
]

function Features() {
  return (
    <section aria-labelledby="features-title" className="mt-16 sm:mt-20">
      <SectionHeading id="features-title" title="Học liệu trực tuyến" subtitle="Ôn lại bài bất cứ lúc nào." />
      <ul className="mt-8 grid gap-5 sm:grid-cols-3">
        {FEATURES.map(({ title, text, icon }) => (
          <li key={title} className="rounded-xl border border-line bg-surface p-6 text-center shadow-card">
            <span aria-hidden="true" className="brand-surface mx-auto grid size-14 place-items-center rounded-2xl">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {icon}
              </svg>
            </span>
            <h3 className="mt-4 font-semibold leading-snug">{title}</h3>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Faq() {
  const items: [string, ReactNode][] = [
    [
      'Trung tâm SPACE-X có thật không?',
      'Không. SPACE-X là trung tâm hư cấu của một đồ án sinh viên, đây là môi trường thử nghiệm.',
    ],
    [
      'Mua khóa học và thanh toán thế nào?',
      'Mở trang khóa học. Khóa miễn phí bấm "Học miễn phí". Khóa trả phí bấm "Mua khóa học", làm theo hướng dẫn chuyển khoản trên trang đơn hàng rồi chờ quản trị viên xác nhận. Đây là môi trường thử nghiệm, không thu tiền thật.',
    ],
    [
      'Có cần tạo tài khoản không?',
      'Xem danh sách khóa học thì không cần. Đọc bài, tìm kiếm và lưu tiến độ cần đăng nhập bằng email hoặc tài khoản Google.',
    ],
    ['Dùng trên điện thoại được không?', 'Được. Giao diện co giãn theo màn hình và có chế độ sáng, tối ở góc trên bên phải.'],
    [
      'Quên mật khẩu thì làm thế nào?',
      'Hiện chưa có email tự đặt lại mật khẩu. Hãy email cho quản trị viên tại lienhe@space-x.example (địa chỉ hư cấu) từ đúng email bạn đã đăng ký; quản trị viên xác minh rồi cấp mật khẩu tạm. Không đăng yêu cầu này ở trang góp ý công khai. Nếu đăng nhập bằng Google thì bạn không cần mật khẩu.',
    ],
    [
      'Dữ liệu cá nhân của tôi được dùng thế nào?',
      <>
        Chỉ để đăng nhập, hiển thị tên, lưu tiến độ học, ghi danh và đơn hàng; không có quảng cáo. Chi tiết ở{' '}
        <Link to="/chinh-sach-bao-mat" className="link">
          Chính sách bảo mật
        </Link>
        .
      </>,
    ],
  ]
  return (
    <section id="hoi-dap" aria-labelledby="faq-title" className="mt-16 scroll-mt-20 sm:mt-20">
      <SectionHeading id="faq-title" title="Câu hỏi thường gặp" />
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[18rem_1fr]">
        <div className="brand-surface rounded-xl p-6 shadow-card lg:sticky lg:top-40">
          <span aria-hidden="true" className="grid size-12 place-items-center rounded-xl border border-white/30">
            <HelpIcon />
          </span>
          <p className="mt-4 text-lg font-bold leading-snug">Chưa thấy câu trả lời?</p>
          <p className="mt-2 text-sm text-on-brand-muted">Xem hướng dẫn chi tiết hoặc trang liên hệ của trung tâm.</p>
          <div className="mt-5 flex flex-col gap-3">
            <Link to="/huong-dan-thanh-toan" className="btn btn-highlight">
              Cách mua khóa học
            </Link>
            <Link to="/lien-he" className="btn btn-on-brand">
              Liên hệ trung tâm
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          {items.map(([question, answer], index) => (
            <details key={question} className="group rounded-xl border border-line bg-surface px-5 py-4 shadow-card open:border-accent">
              <summary className="flex cursor-pointer list-none items-center gap-4 font-semibold">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-sm text-accent">
                  {index + 1}
                </span>
                <span className="flex-1">{question}</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-5 shrink-0 text-muted transition group-open:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </summary>
              <p className="mt-3 text-muted sm:pl-12">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function SignUpBand() {
  const { state } = useAuth()
  if (state.status !== 'anonymous') return null
  return (
    <section
      aria-labelledby="cta-title"
      className="brand-surface mt-16 rounded-2xl px-6 py-10 shadow-lift sm:mt-20 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-10"
    >
      <div>
        <h2 id="cta-title" className="text-2xl font-bold tracking-tight">
          Tạo tài khoản học viên
        </h2>
        <p className="mt-1">Một phút là xong, dùng để đọc bài và lưu tiến độ.</p>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4 sm:mt-0">
        <Link to="/dang-ky" className="btn btn-highlight">
          Tạo tài khoản
        </Link>
        <Link to="/dang-nhap" className="text-sm font-semibold underline underline-offset-4">
          Đã có tài khoản? Đăng nhập
        </Link>
      </div>
    </section>
  )
}

export default function HomePage() {
  const { state, reload } = useLoad(() => fetchCatalog(), 'catalog')
  const { hash } = useLocation()

  // Liên kết kiểu /#hoi-dap từ trang khác: trình duyệt không tự cuộn khi chuyển trang trong ứng dụng.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash])

  const courses = state.kind === 'ok' ? state.data : null
  return (
    <>
      <Hero courses={courses} />
      <Courses courses={courses} status={state.kind} onReload={reload} />
      {courses && <CategoryTiles courses={courses} />}
      <LearningSteps />
      <Features />
      <LatestNews />
      <Faq />
      <SignUpBand />
    </>
  )
}
