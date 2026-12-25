import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { fetchCategories, type CatalogCourse } from './catalogApi'
import { openAssistant } from './assistantContext'
import ProgressBar from './ProgressBar'
import NewsCover from './NewsCover'
import SectionHead from './SectionHead'
import type { CourseProgress } from './learningApi'
import { ARTICLES } from './newsData'
import { formatDate } from './newsDate'
import { useLoad } from './useLoad'

// Biểu tượng nét 24x24 tự vẽ cho từng lĩnh vực; lĩnh vực do Admin thêm sau dùng hình chung.
const CATEGORY_ICONS: Record<string, string> = {
  'tin-hoc-van-phong': 'M6 3h8l5 5v13H6z M14 3v5h5 M9 13h7 M9 16.5h7',
  'lap-trinh': 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
  'thiet-ke-web': 'M3 5h18v14H3z M3 9h18 M6 7h.01 M9 7h.01 M7 13h5 M7 16h9',
  'do-hoa-da-phuong-tien': 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9h.01',
  'phan-tich-du-lieu': 'M4 20h16 M7 20v-6 M12 20V6 M17 20v-9',
  'tri-tue-nhan-tao-ung-dung': 'M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4',
  'mang-may-tinh-va-he-thong': 'M12 3v5 M5 16v-4h14v4 M12 8v4 M9 3h6v5H9z M2 16h6v5H2z M16 16h6v5h-6z',
  'kiem-thu-phan-mem': 'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3 M8 15h8',
  'tin-hoc-pho-thong': 'M2 9l10-5 10 5-10 5z M6 11.5V16c3 3 9 3 12 0v-4.5 M22 9v6',
}
const OTHER_ICON = 'M4 5h16v11H4z M2 19h20'

function Icon({ path, className = 'size-6' }: { path: string; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

// Số cột theo số thẻ để hàng cuối không hở bên phải: 4 thẻ thì 4 cột. Màn hẹp luôn 2 cột.
const TILE_COLUMNS: Record<number, string> = {
  1: 'sm:grid-cols-1 sm:max-w-xs',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
  5: 'sm:grid-cols-3 lg:grid-cols-5',
}

// Các lĩnh vực đang có khóa, dạng lưới ô có biểu tượng cam. Phần phụ của trang chủ: chưa tải được thì ẩn cả mục.
export function CategoryTiles({ courses }: { courses: CatalogCourse[] }) {
  // Hàm async để lỗi nào cũng thành trạng thái lỗi của useLoad.
  const { state } = useLoad(async () => fetchCategories(), 'home-categories')
  if (state.kind !== 'ok' || !state.data?.length) return null
  const shown = state.data
    .map((category) => ({ category, count: courses.filter((course) => course.category.slug === category.slug).length }))
    .filter(({ count }) => count > 0)
  if (shown.length === 0) return null

  return (
    <section aria-labelledby="fields-title" className="mt-14 sm:mt-16">
      <SectionHead id="fields-title" title="Lĩnh vực đào tạo" subtitle="Chọn hướng học theo việc bạn muốn làm được." to="/danh-sach-khoa-hoc" />
      <ul className={`mt-8 grid grid-cols-2 gap-4 ${TILE_COLUMNS[Math.min(shown.length, 5)]}`}>
        {shown.map(({ category, count }) => (
          <li key={category.id}>
            <Link
              to={`/danh-sach-khoa-hoc?nhom=${encodeURIComponent(category.slug)}`}
              className="group flex h-full flex-col items-center rounded-2xl border border-line bg-surface px-3 py-6 text-center transition hover:border-orange hover:shadow-lift"
            >
              <span className="grid size-16 place-items-center rounded-full bg-accent-soft text-orange">
                <Icon path={CATEGORY_ICONS[category.slug] ?? OTHER_ICON} className="size-8" />
              </span>
              <span className="mt-4 block font-bold leading-snug group-hover:text-accent">{category.name}</span>
              <span className="mt-1 block text-sm text-muted">{`${count} khóa học`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// "Học tiếp" cho người đã đăng nhập: bài đang dở của khóa đầu tiên chưa học xong. Không có thì không hiện gì.
export function ResumeBand({ progress }: { progress: CourseProgress[] }) {
  const pick = progress.find((p) => p.continueLesson !== null && p.completedLessons > 0 && p.percent < 100)
    ?? progress.find((p) => p.continueLesson !== null && p.percent < 100)
  if (!pick || !pick.continueLesson) return null
  return (
    <section aria-labelledby="resume-title" className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-2xl border border-line bg-sunken p-5 sm:p-6">
      <div className="min-w-0 flex-1 basis-64">
        <h2 id="resume-title" className="text-sm font-bold uppercase tracking-wide text-accent">
          Học tiếp
        </h2>
        <p className="mt-1 truncate text-lg font-bold">{pick.continueLesson.title}</p>
        <p className="text-sm text-muted">
          {pick.courseTitle} · {pick.completedLessons}/{pick.totalLessons} bài hoàn thành
        </p>
        <div className="mt-3 max-w-md">
          <ProgressBar percent={pick.percent} label={`Tiến độ ${pick.courseTitle}`} />
        </div>
      </div>
      <Link to={`/bai/${encodeURIComponent(pick.continueLesson.slug)}`} className="btn btn-primary">
        Vào học tiếp
      </Link>
    </section>
  )
}

// Banner mời hỏi trợ lý AI; nút mở khung chat nổi ở góc dưới phải.
export function AssistantBanner() {
  return (
    <section aria-labelledby="ai-title" className="mt-14 overflow-hidden rounded-3xl bg-accent-soft px-6 py-8 sm:mt-16 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-10 sm:py-10">
      <div className="max-w-xl">
        <p className="text-sm font-bold uppercase tracking-wide text-accent">Trợ lý AI SPACE-X</p>
        <h2 id="ai-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Vướng bài? Hỏi trợ lý ngay
        </h2>
        <p className="mt-2 text-muted">
          Trợ lý trả lời dựa trên bài học của trung tâm và kèm nguồn trích dẫn để bạn mở đúng đoạn. Trợ lý AI có thể sai, hãy đối chiếu với bài.
        </p>
        <button type="button" onClick={openAssistant} className="btn btn-primary mt-5">
          Hỏi trợ lý
        </button>
      </div>
      {/* Ảnh chụp màn hình thật của khung chat (docs/NGUON-ANH.md), không phải hình vẽ. */}
      <img
        src="/minh-hoa/tro-ly-trich-dan.webp"
        alt="Khung trợ lý AI trả lời câu hỏi về khóa chính của bảng, kèm mục Nguồn trích dẫn tới đúng mục của bài"
        width={840}
        height={1102}
        loading="lazy"
        decoding="async"
        className="mx-auto mt-6 h-auto w-72 max-w-full shrink-0 rounded-2xl border border-line shadow-lift sm:mx-0 sm:mt-0"
      />
    </section>
  )
}

// Số liệu tính từ dữ liệu thật của danh mục.
export function Counters({ courses }: { courses: CatalogCourse[] }) {
  if (courses.length === 0) return null
  const items: [string, string][] = [
    [String(courses.length), 'khóa học đang mở'],
    [String(new Set(courses.map((course) => course.category.id)).size), 'lĩnh vực có khóa học'],
    [String(courses.reduce((sum, course) => sum + course.lessonCount, 0)), 'bài học đã đăng'],
    [String(courses.filter((course) => course.accessType === 'FREE').length), 'khóa học miễn phí'],
  ]
  return (
    <section aria-label="Số liệu của trung tâm" className="mt-14 sm:mt-16">
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map(([value, label]) => (
          // Đọc theo thứ tự thuật ngữ rồi định nghĩa (dt trước dd); flex-col-reverse đảo lại để số nổi bật ở trên.
          <div key={label} className="flex flex-col-reverse rounded-2xl bg-sunken px-4 py-6 text-center">
            <dt className="mt-1 text-sm text-muted">{label}</dt>
            <dd className="text-3xl font-extrabold tabular-nums sm:text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

const CAN_DO = [
  'Đọc bài ngắn có ví dụ, bảng và mã mẫu, cả trên điện thoại.',
  'Tự kiểm tra bằng câu hỏi trắc nghiệm cuối bài (hiện có ở một số bài).',
  'Lưu tiến độ và bấm "Học tiếp" để vào đúng bài đang dở.',
  'Hỏi trợ lý AI khi vướng, câu trả lời kèm nguồn trích dẫn từ bài học.',
]

// Bốn việc người học làm được: hình minh họa bên trái, danh sách và nút bên phải.
export function WhatYouCanDo() {
  return (
    <section aria-labelledby="can-do-title" className="mt-14 grid items-center gap-8 sm:mt-16 lg:grid-cols-2 lg:gap-14">
      <img
        src="/minh-hoa/tu-kiem-tra.webp"
        alt="Phần Tự kiểm tra cuối bài: chọn đáp án, bấm Kiểm tra và đọc lời giải thích kèm liên kết Xem lại mục này"
        width={1344}
        height={912}
        loading="lazy"
        decoding="async"
        className="mx-auto h-auto w-full max-w-lg rounded-2xl border border-line shadow-lift"
      />
      <div>
        <h2 id="can-do-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Bốn việc bạn làm được ở SPACE-X
        </h2>
        <span aria-hidden="true" className="mt-2 block h-1 w-12 rounded-full bg-orange" />
        <ul aria-label="Các việc làm được" className="mt-6 space-y-3">
          {CAN_DO.map((text) => (
            <li key={text} className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-orange">
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12l5 5 9-10" />
                </svg>
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <Link to="/danh-sach-khoa-hoc" className="btn btn-primary mt-7">
          Xem tất cả khóa học
        </Link>
      </div>
    </section>
  )
}

export function LatestNews(): ReactNode {
  const latest = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  return (
    <section aria-labelledby="latest-title" className="mt-14 sm:mt-16">
      <SectionHead id="latest-title" title="Tin mới" subtitle="Gợi ý học tập từ trung tâm." to="/tin-tuc" />
      <ul aria-label="Tin mới" className="mt-8 grid gap-6 md:grid-cols-3">
        {latest.map((article) => (
          <li key={article.slug}>
            <Link
              to={`/tin-tuc/${article.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-1 hover:shadow-lift"
            >
              <NewsCover slug={article.slug} tag={article.tag} fallback="bg-accent-soft" />
              <span className="flex flex-1 flex-col p-5">
                <span className="font-bold leading-snug group-hover:text-accent">{article.title}</span>
                <span className="mt-2 line-clamp-3 text-sm text-muted">{article.summary}</span>
                <span className="mt-auto pt-3 text-xs text-muted">{formatDate(article.date)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
