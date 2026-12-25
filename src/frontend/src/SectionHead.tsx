import { Link } from 'react-router'
import { SECONDARY } from './buttons'

// Tiêu đề một mục lớn kiểu EduPress: tiêu đề và dòng mô tả bên trái, nút viền "Tất cả" bên phải (không có `to` thì không hiện nút).
export default function SectionHead({
  id,
  title,
  subtitle,
  to,
  action = 'Tất cả',
}: {
  id: string
  title: string
  subtitle?: string
  to?: string
  action?: string
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h2 id={id} className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <span aria-hidden="true" className="mt-2 block h-1 w-12 rounded-full bg-orange" />
        {subtitle && <p className="mt-2 max-w-2xl text-muted">{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className={SECONDARY}>
          {action}
        </Link>
      )}
    </div>
  )
}
