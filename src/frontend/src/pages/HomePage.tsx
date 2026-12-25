import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { featured } from '../featuredCourses'
import CourseCard from '../CourseCard'
import HeroArt from '../HeroArt'
import { AssistantBanner, CategoryTiles, Counters, LatestNews, ResumeBand, WhatYouCanDo } from '../HomeSections'
import LoadError from '../LoadError'
import SectionHead from '../SectionHead'
import { useAuth } from '../useAuth'
import type { CourseProgress } from '../learningApi'
import { useLoad } from '../useLoad'
import { useMyProgress } from '../useMyProgress'
import { HelpIcon } from '../icons'

type Status = 'loading' | 'error' | 'ok'

// Trang chủ chỉ giới thiệu hai hàng thẻ (3 cột); đầy đủ và bộ lọc ở trang danh sách.
const HOME_CARDS = 6

// Ảnh chụp bàn học ở banner (nguồn ghi ở docs/NGUON-ANH.md). Là ảnh đầu trang nên tải ngay; lỗi thì dùng hình vẽ.
function HeroPhoto() {
  const [failed, setFailed] = useState(false)
  if (failed) return <HeroArt className="mx-auto hidden w-full max-w-lg lg:block" />
  return (
    <img
      data-testid="hero-photo"
      src="/minh-hoa/hero.webp"
      alt=""
      aria-hidden="true"
      width={1200}
      height={800}
      fetchPriority="high"
      decoding="async"
      onError={() => setFailed(true)}
      className="mx-auto aspect-[3/2] w-full max-w-xl rounded-3xl object-cover shadow-lift"
    />
  )
}

// Banner đầu trang, nền nhạt: lời giới thiệu và một nút bên trái, hình minh họa bên phải.
function Hero() {
  return (
    <section className="full-bleed -mt-8 overflow-hidden bg-accent-soft py-10 sm:-mt-10 sm:py-14">
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Ôn Tin học dễ hơn, học đến đâu chắc đến đó
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Bài viết ngắn có ví dụ, câu hỏi tự kiểm tra và trợ lý AI trả lời kèm nguồn trích dẫn. Dành cho học sinh ôn Tin
            học và người mới học Python, SQL, Excel.
          </p>
          <Link to="/#khoa-hoc" className="btn btn-primary btn-hero mt-7">
            Xem khóa học
          </Link>
        </div>
        <HeroPhoto />
      </div>
    </section>
  )
}

// Khóa nổi bật: ba cột; đầy đủ và bộ lọc ở trang danh sách.
function Courses({
  courses,
  mine,
  status,
  onReload,
}: {
  courses: CatalogCourse[] | null
  mine: CourseProgress[]
  status: Status
  onReload: () => void
}) {
  const shown = featured(courses ?? [])

  return (
    <section id="khoa-hoc" aria-labelledby="courses-title" className="mt-14 scroll-mt-24 sm:mt-16">
      <SectionHead id="courses-title" title="Khóa học nổi bật" subtitle="Chọn khóa phù hợp, xem đề cương và học phí trước khi quyết định." to="/danh-sach-khoa-hoc" />
      {status === 'loading' && <p className="mt-4 text-muted">Đang tải danh sách khóa học...</p>}
      {status === 'error' && <LoadError message="Không tải được danh sách khóa học." onRetry={onReload} />}
      {status === 'ok' && courses?.length === 0 && <p className="mt-4 text-muted">Chưa có khóa học nào.</p>}
      {status === 'ok' && courses !== null && courses.length > 0 && (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.slice(0, HOME_CARDS).map((course) => (
            <CourseCard key={course.id} course={course} heading="h3" mine={mine.find((p) => p.courseSlug === course.slug)} />
          ))}
        </ul>
      )}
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
    <section id="hoi-dap" aria-labelledby="faq-title" className="mt-14 scroll-mt-20 sm:mt-16">
      <SectionHead id="faq-title" title="Câu hỏi thường gặp" />
      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[18rem_1fr]">
        <div className="rounded-2xl border border-line bg-sunken p-6 lg:sticky lg:top-40">
          <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-accent-soft text-orange">
            <HelpIcon />
          </span>
          <p className="mt-4 text-lg font-bold leading-snug">Chưa thấy câu trả lời?</p>
          <p className="mt-2 text-sm text-muted">Xem hướng dẫn chi tiết hoặc trang liên hệ của trung tâm.</p>
          <div className="mt-5 flex flex-col gap-3">
            <Link to="/huong-dan-thanh-toan" className="btn btn-primary">
              Cách mua khóa học
            </Link>
            <Link to="/lien-he" className="btn btn-secondary">
              Liên hệ trung tâm
            </Link>
          </div>
        </div>
        <div className="space-y-3">
          {items.map(([question, answer], index) => (
            <details key={question} className="group rounded-2xl border border-line bg-surface px-5 py-4 open:border-accent">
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
      className="mt-14 rounded-3xl bg-accent-soft px-6 py-10 sm:mt-16 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-10"
    >
      <div>
        <h2 id="cta-title" className="text-2xl font-bold tracking-tight">
          Tạo tài khoản học viên
        </h2>
        <p className="mt-1 text-muted">Một phút là xong, dùng để đọc bài và lưu tiến độ.</p>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4 sm:mt-0">
        <Link to="/dang-ky" className="btn btn-primary">
          Tạo tài khoản
        </Link>
        <Link to="/dang-nhap" className="link text-sm font-semibold">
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
  // Tiến độ chỉ là phần phụ: chưa đăng nhập, đang tải hoặc lỗi thì không có "Học tiếp" và thẻ khóa hiện như cũ, không báo lỗi.
  const progress = useMyProgress()
  const mine = progress.state.kind === 'ok' ? (progress.state.data ?? []) : []
  return (
    <>
      <Hero />
      <ResumeBand progress={mine} />
      {courses && <CategoryTiles courses={courses} />}
      <Courses courses={courses} mine={mine} status={state.kind} onReload={reload} />
      <AssistantBanner />
      {courses && <Counters courses={courses} />}
      <WhatYouCanDo />
      <LatestNews />
      <Faq />
      <SignUpBand />
    </>
  )
}
