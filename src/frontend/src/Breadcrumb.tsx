import { Link } from 'react-router'

export type Crumb = { label: string; to?: string }

// Đường dẫn ở trang con, dạng dải xám nhạt ngay dưới đầu trang: Trang chủ › Khóa học › Tên khóa. Mục cuối là trang đang mở.
export default function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Đường dẫn" className="full-bleed -mt-8 bg-sunken py-3 text-sm sm:-mt-10">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
        {items.map((item, index) => (
          <li key={`${index}-${item.label}`} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">›</span>}
            {item.to ? (
              <Link to={item.to} className="hover:text-accent hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="max-w-[60vw] truncate font-medium text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
