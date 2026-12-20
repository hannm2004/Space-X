import { useState } from 'react'
import { Link } from 'react-router'
import { SECONDARY } from './buttons'
import { fetchLessons } from './learningApi'
import { useLoad } from './useLoad'

// Mục lục các bài của khóa, đặt cạnh bài đang đọc. Chỉ là phần phụ: đang tải hoặc lỗi thì không hiện gì,
// người học vẫn có "Bài trước / Bài sau" ở cuối bài.
export default function LessonOutline({ courseSlug, currentSlug }: { courseSlug: string; currentSlug: string }) {
  // Hàm async để lỗi nào cũng thành trạng thái lỗi của useLoad.
  const { state } = useLoad(async () => fetchLessons(courseSlug), courseSlug)
  const [open, setOpen] = useState(false)

  if (state.kind !== 'ok' || state.data.length === 0) return null

  return (
    <nav aria-label="Mục lục khóa" className="mx-auto mb-6 w-full max-w-2xl lg:sticky lg:top-32 lg:mx-0 lg:mb-0 lg:w-72 lg:shrink-0">
      {/* Màn hẹp gập danh sách lại để bài học nằm ngay đầu trang; từ lg trở lên luôn mở ở cột bên. */}
      <div className="lg:hidden">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${SECONDARY} w-full`}>
          Mục lục khóa ({state.data.length} bài)
        </button>
      </div>
      <p aria-hidden="true" className="hidden font-bold lg:block">
        Mục lục khóa
      </p>
      <ol
        className={`${open ? 'block' : 'hidden'} mt-2 max-h-[calc(100dvh-14rem)] overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-card lg:block`}
      >
        {state.data.map((lesson, index) => (
          <li key={lesson.id}>
            <Link
              to={`/bai/${encodeURIComponent(lesson.slug)}`}
              aria-current={lesson.slug === currentSlug ? 'page' : undefined}
              className="flex gap-2.5 rounded-lg px-2.5 py-2 text-sm leading-snug hover:bg-sunken aria-[current=page]:bg-accent-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent"
            >
              <span aria-hidden="true" className="w-5 shrink-0 text-right tabular-nums text-muted">
                {index + 1}
              </span>
              <span>{lesson.title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
