import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { fetchCatalog, fetchCategories } from './catalogApi'
import { useLoad } from './useLoad'

const FEATURED = 8
const ITEM = 'flex items-center justify-between gap-2 rounded-md px-2 py-2 text-sm hover:bg-sunken hover:text-accent'

function Chevron({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

// Nội dung bảng xổ xuống, chỉ tải khi mở. Lỗi tải thì vẫn còn liên kết tới danh sách đầy đủ.
function Panel() {
  const categories = useLoad(fetchCategories, 'menu-categories')
  const courses = useLoad(() => fetchCatalog(), 'menu-courses')
  const groups = categories.state.kind === 'ok' ? categories.state.data : []
  const all = courses.state.kind === 'ok' ? courses.state.data : []
  // Khóa trả phí trước, thiếu thì thêm khóa miễn phí.
  const featured = [...all.filter((c) => c.accessType === 'PAID'), ...all.filter((c) => c.accessType === 'FREE')].slice(0, FEATURED)

  return (
    <div className="absolute left-0 top-full z-40 w-[min(44rem,calc(100vw-2rem))] rounded-b-xl border border-line bg-surface p-4 text-ink shadow-lift">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="border-b border-line pb-2 font-bold">Lĩnh vực đào tạo</p>
          <ul aria-label="Lĩnh vực đào tạo" className="mt-1">
            {groups.map((group) => (
              <li key={group.id}>
                <Link to={`/danh-sach-khoa-hoc?nhom=${encodeURIComponent(group.slug)}`} className={ITEM}>
                  {group.name}
                  <Chevron className="size-4 shrink-0 text-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="border-b border-line pb-2 font-bold">Khóa học nổi bật</p>
          <ul aria-label="Khóa học nổi bật" className="mt-1">
            {featured.map((course) => (
              <li key={course.id}>
                <Link to={`/khoa-hoc/${encodeURIComponent(course.slug)}`} className={ITEM}>
                  {course.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-2 border-t border-line pt-3">
        <Link to="/danh-sach-khoa-hoc" className="link text-sm font-semibold">
          Xem tất cả khóa học
        </Link>
      </p>
    </div>
  )
}

// Mục "Khóa học" ở thanh đầu trang: liên kết tới danh sách, kèm nút mở bảng lĩnh vực và khóa nổi bật.
export default function CourseMenu({ active, linkClass = '' }: { active: boolean; linkClass?: string }) {
  const location = useLocation()
  // Nhớ mở ở trang nào: chuyển trang thì tự đóng.
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === location.key
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function handleMouseDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpenAt(null)
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [open])

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return
    setOpenAt(null)
    buttonRef.current?.focus()
  }

  // Rê chuột thì mở như menu thường; chạm trên điện thoại chỉ mở bằng nút.
  const hover = (value: string | null) => (event: PointerEvent) => {
    if (event.pointerType === 'mouse') setOpenAt(value)
  }

  return (
    <div
      ref={containerRef}
      onKeyDown={handleKeyDown}
      onPointerEnter={hover(location.key)}
      onPointerLeave={hover(null)}
      className="relative flex items-center"
    >
      <Link to="/danh-sach-khoa-hoc" className={linkClass} aria-current={active ? 'page' : undefined}>
        Khóa học
      </Link>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Mở danh mục khóa học"
        aria-expanded={open}
        onClick={() => setOpenAt(open ? null : location.key)}
        className="btn-icon btn-icon-plain"
      >
        <Chevron className="size-4 rotate-90" />
      </button>
      {open && <Panel />}
    </div>
  )
}
