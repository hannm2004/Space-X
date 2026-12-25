import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useCart } from './cartStore'
import type { CatalogCourse } from './catalogApi'
import CourseCover from './CourseCover'
import { formatVnd, LEVEL_LABELS } from './courseLabels'
import { CartIcon } from './icons'
import type { CourseProgress } from './learningApi'
import ProgressBar from './ProgressBar'

type Props = {
  course: CatalogCourse
  /** Tiến độ của người đang đăng nhập cho khóa này, nếu có. */
  mine?: CourseProgress
  /** Cấp tiêu đề theo vị trí trên trang: dưới h1 thì h2, dưới h2 thì h3. */
  heading: 'h2' | 'h3'
}

// Một thông tin ngắn kèm biểu tượng; biểu tượng chỉ trang trí, chữ nói đủ nghĩa.
function Fact({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icon} />
      </svg>
      <span>{children}</span>
    </span>
  )
}

const LESSON_ICON = 'M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z M12 6v13.5'
const CLOCK_ICON = 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M12 8v4l3 2'
const LEVEL_ICON = 'M5 19v-4 M12 19v-9 M19 19V5'

// Thẻ một khóa, dùng ở trang chủ và trang danh sách: cả thẻ là một liên kết tới trang khóa.
export default function CourseCard({ course, mine, heading: Heading }: Props) {
  const cart = useCart()
  const forSale = course.accessType === 'PAID' && course.tuitionVnd > 0
  const inCart = cart.has(course.id)
  return (
    <li className="relative">
      {/* Nút nằm ngoài liên kết: không lồng phần tử bấm được vào nhau. */}
      {forSale && (
        <button
          type="button"
          aria-label={inCart ? `Bỏ ${course.title} khỏi giỏ` : `Thêm ${course.title} vào giỏ`}
          title={inCart ? 'Bỏ khỏi giỏ' : 'Thêm vào giỏ'}
          onClick={() => (inCart ? cart.remove(course.id) : cart.add(course.id))}
          className={`btn-icon btn-cart absolute right-2 top-2 z-10 ${inCart ? 'is-in-cart' : ''}`}
        >
          <CartIcon />
        </button>
      )}
      <Link
        to={`/khoa-hoc/${encodeURIComponent(course.slug)}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card transition hover:-translate-y-1 hover:border-accent hover:shadow-lift"
      >
        <span className="relative block">
          {/* Ảnh bìa công khai (khách cũng thấy). Khóa chưa có ảnh thì CourseCover vẽ hình mặc định. */}
          <CourseCover slug={course.slug} coverImageUrl={course.coverImageUrl} />
          <span className="absolute bottom-2 left-2 max-w-[85%] truncate rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink shadow-card">
            {course.category.name}
          </span>
        </span>
        <span className="flex flex-1 flex-col p-4">
          <Heading className="line-clamp-2 text-base font-bold leading-snug group-hover:text-accent">{course.title}</Heading>
          {course.description && <span className="mt-1.5 line-clamp-2 text-sm text-muted">{course.description}</span>}
          <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {/* Số bài đã đăng; khóa chưa có bài ghi "Sắp có bài" thay vì "0 bài" để không giống một lỗi. */}
            <Fact icon={LESSON_ICON}>{course.lessonCount > 0 ? `${course.lessonCount} bài` : 'Sắp có bài'}</Fact>
            {course.totalHours > 0 && <Fact icon={CLOCK_ICON}>{`${course.totalHours} giờ`}</Fact>}
            <Fact icon={LEVEL_ICON}>{LEVEL_LABELS[course.level]}</Fact>
          </span>
          {mine && mine.totalLessons > 0 && (
            <span className="mt-3 block">
              <ProgressBar percent={mine.percent} label={`Tiến độ ${course.title}`} />
              <span className="mt-1.5 block text-sm text-muted">
                {mine.completedLessons}/{mine.totalLessons} bài hoàn thành
              </span>
            </span>
          )}
          <span className="mt-auto block pt-3">
            <span className="flex items-center justify-between gap-3 border-t border-line pt-3">
              {course.accessType === 'FREE' ? (
                <span className="text-lg font-bold text-success">Miễn phí</span>
              ) : course.tuitionVnd > 0 ? (
                <span className="text-lg font-bold tabular-nums text-highlight">{formatVnd(course.tuitionVnd)}</span>
              ) : (
                <span className="text-sm font-medium text-muted">Học phí đang cập nhật</span>
              )}
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-accent">
                Xem khóa
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4 transition group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14 M13 6l6 6-6 6" />
                </svg>
              </span>
            </span>
          </span>
        </span>
      </Link>
    </li>
  )
}
