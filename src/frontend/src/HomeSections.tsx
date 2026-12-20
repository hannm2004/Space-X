import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { fetchCategories, type CatalogCourse } from './catalogApi'
import SectionHeading from './SectionHeading'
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

// Các lĩnh vực đào tạo dạng ô. Phần phụ của trang chủ: chưa tải được thì ẩn cả mục.
export function CategoryTiles({ courses }: { courses: CatalogCourse[] }) {
  // Hàm async để lỗi nào cũng thành trạng thái lỗi của useLoad.
  const { state } = useLoad(async () => fetchCategories(), 'home-categories')
  if (state.kind !== 'ok' || !state.data?.length) return null

  return (
    <section aria-labelledby="fields-title" className="full-bleed mt-16 bg-sunken py-12 sm:mt-20 sm:py-16">
      <SectionHeading id="fields-title" title="Lĩnh vực đào tạo" subtitle="Chọn hướng học theo việc bạn muốn làm được." />
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {state.data.map((category) => {
          const count = courses.filter((course) => course.category.slug === category.slug).length
          return (
            <li key={category.id}>
              <Link
                to={`/danh-sach-khoa-hoc?nhom=${encodeURIComponent(category.slug)}`}
                className="group flex h-full flex-col items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-accent hover:shadow-lift sm:flex-row sm:items-center sm:p-5"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                  <Icon path={CATEGORY_ICONS[category.slug] ?? OTHER_ICON} />
                </span>
                <span className="block">
                  <span className="block font-bold leading-snug group-hover:text-accent">{category.name}</span>
                  <span className="mt-0.5 block text-sm text-muted">{count > 0 ? `${count} khóa học` : 'Chưa có khóa'}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const STEPS: [string, string][] = [
  ['Chọn khóa học', 'Xem đề cương, số bài và học phí công khai trước khi quyết định.'],
  ['Ghi danh', 'Khóa miễn phí bấm "Học miễn phí"; khóa trả phí đặt đơn và thanh toán thử.'],
  ['Đọc bài và làm bài tập', 'Bài viết có ví dụ, bảng, mã mẫu và bài tập ở cuối.'],
  ['Theo dõi tiến độ', 'Đánh dấu bài đã xong và bấm "Học tiếp" để vào đúng chỗ đang dở.'],
]

export function LearningSteps() {
  return (
    <section aria-labelledby="steps-title" className="mt-16 sm:mt-20">
      <SectionHeading id="steps-title" title="Học tại SPACE-X thế nào?" subtitle="Bốn bước, tự học theo nhịp của bạn." />
      <ol aria-label="Các bước học" className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([title, text], index) => (
          <li key={title} className="relative rounded-xl border border-line bg-surface p-5 pt-8 shadow-card">
            <span aria-hidden="true" className="absolute -top-4 left-5 grid size-10 place-items-center rounded-full bg-highlight text-lg font-extrabold text-on-highlight shadow-card">
              {index + 1}
            </span>
            <h3 className="font-bold leading-snug">{title}</h3>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function LatestNews(): ReactNode {
  const latest = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
  return (
    <section aria-labelledby="latest-title" className="mt-16 sm:mt-20">
      <SectionHeading id="latest-title" title="Tin mới" subtitle="Gợi ý học tập từ trung tâm." />
      <ul aria-label="Tin mới" className="mt-8 grid gap-5 md:grid-cols-3">
        {latest.map((article) => (
          <li key={article.slug}>
            <Link
              to={`/tin-tuc/${article.slug}`}
              className="group flex h-full flex-col rounded-xl border border-line bg-surface p-5 shadow-card transition hover:border-accent hover:shadow-lift"
            >
              <span className="self-start rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">{article.tag}</span>
              <span className="mt-3 font-bold leading-snug group-hover:text-accent">{article.title}</span>
              <span className="mt-2 line-clamp-3 text-sm text-muted">{article.summary}</span>
              <span className="mt-auto pt-3 text-xs text-muted">{formatDate(article.date)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center">
        <Link to="/tin-tuc" className="link font-semibold">
          Xem tất cả tin
        </Link>
      </p>
    </section>
  )
}
