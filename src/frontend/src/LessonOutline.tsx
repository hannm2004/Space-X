import { useState } from 'react'
import { Link } from 'react-router'
import { SECONDARY } from './buttons'
import { fetchProgress, type LessonSummary } from './learningApi'
import type { LessonSection } from './lessonText'
import { useLoad } from './useLoad'

type Props = {
  courseSlug: string
  currentSlug: string
  /** Các bài đã đăng của khóa theo thứ tự; null khi đang tải hoặc tải lỗi (khi đó không hiện gì). */
  lessons: LessonSummary[] | null
  /** Các mục trong bài đang đọc (kể cả "Kiểm tra ngắn"), liệt kê ngay dưới bài đó. */
  sections: LessonSection[]
  /** Mục đang ở gần đỉnh màn hình. */
  activeSectionId?: string
  /** Đổi giá trị này (ví dụ sau khi vừa hoàn thành bài) để tải lại số bài hoàn thành. */
  refreshKey?: number
}

// Mục lục khóa dạng "tuyến": một đường dọc mảnh, mỗi bài là một ga có số. Bài đang đọc nổi bằng hình (ga tô đặc) và chữ
// "Đang đọc" chứ không chỉ bằng màu, và có các mục của bài ngay bên dưới. Chỉ là phần phụ: không có dữ liệu thì không hiện,
// người học vẫn có "Bài trước / Bài sau" ở cuối bài.
// API tiến độ chỉ cho tổng số bài đã xong của khóa, không cho biết từng bài đã xong hay chưa, nên ga không đánh dấu "đã xong".
export default function LessonOutline({ courseSlug, currentSlug, lessons, sections, activeSectionId, refreshKey = 0 }: Props) {
  // Hàm async để lỗi nào cũng thành trạng thái lỗi của useLoad; lỗi thì chỉ bỏ dòng "x/y bài hoàn thành".
  const { state: progress } = useLoad(
    async () => (await fetchProgress()).find((item) => item.courseSlug === courseSlug) ?? null,
    `${courseSlug}:${refreshKey}`,
  )
  const [open, setOpen] = useState(false)
  // Giữ số lần trước trong lúc tải lại để dòng "x/y bài hoàn thành" không nhấp nháy biến mất.
  const [completed, setCompleted] = useState<string | null>(null)
  const latest =
    progress.kind === 'ok'
      ? `${progress.data?.completedLessons ?? 0}/${progress.data?.totalLessons ?? lessons?.length ?? 0}`
      : progress.kind === 'error'
        ? null
        : undefined
  if (latest !== undefined && latest !== completed) setCompleted(latest)

  if (lessons === null || lessons.length === 0) return null

  return (
    <nav aria-label="Mục lục khóa" className="mx-auto mb-6 w-full max-w-2xl lg:sticky lg:top-32 lg:mx-0 lg:mb-0 lg:w-72 lg:shrink-0">
      {/* Màn hẹp gập danh sách lại để bài học nằm ngay đầu trang; từ lg trở lên luôn mở ở cột bên. */}
      <div className="lg:hidden">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${SECONDARY} w-full`}>
          Mục lục khóa ({lessons.length} bài)
        </button>
      </div>
      <div className={`${open ? 'block' : 'hidden'} mt-2 lg:mt-0 lg:block`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1">
          <p aria-hidden="true" className="hidden font-bold lg:block">
            Mục lục khóa
          </p>
          {completed !== null && <p className="text-sm text-muted">{`${completed} bài hoàn thành`}</p>}
        </div>
        <ol className="relative mt-2 max-h-[calc(100dvh-14rem)] overflow-y-auto rounded-xl border border-line bg-surface p-3 shadow-card before:absolute before:bottom-6 before:left-[1.5rem] before:top-6 before:w-px before:bg-line">
          {lessons.map((lesson, index) => {
            const current = lesson.slug === currentSlug
            return (
              <li key={lesson.id} className="relative">
                <Link
                  to={`/bai/${encodeURIComponent(lesson.slug)}`}
                  aria-current={current ? 'page' : undefined}
                  className="group relative flex items-start gap-3 rounded-lg py-1.5 pr-2 text-sm leading-snug hover:text-accent aria-[current=page]:font-semibold"
                >
                  <span
                    aria-hidden="true"
                    className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full border border-line bg-surface text-xs tabular-nums text-muted group-aria-[current=page]:border-accent group-aria-[current=page]:bg-accent group-aria-[current=page]:text-on-accent"
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0">
                    {lesson.title}
                    {current && <span className="ml-2 text-xs font-bold text-accent">Đang đọc</span>}
                  </span>
                </Link>
                {current && sections.length > 0 && (
                  <ul aria-label="Trong bài này" className="mb-1 ml-9 space-y-0.5 border-l border-line pl-3">
                    {sections.map((section) => (
                      <li key={section.id}>
                        <Link
                          to={{ hash: `#${section.id}` }}
                          aria-current={section.id === activeSectionId ? 'location' : undefined}
                          className="block rounded px-2 py-1 text-[0.8125rem] leading-snug text-muted hover:text-ink aria-[current=location]:bg-accent-soft aria-[current=location]:font-semibold aria-[current=location]:text-accent"
                        >
                          {section.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </nav>
  )
}
