import { useId, type ReactNode } from 'react'

// Ô số liệu và nhóm ô của trang tổng quan. Số đếm hiện cỡ lớn; chuỗi (tiền) nhỏ hơn để không tràn ô.
export function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className={`mt-1 font-bold tabular-nums ${typeof value === 'number' ? 'text-4xl' : 'text-2xl sm:text-3xl'}`}>
        {typeof value === 'number' ? value.toLocaleString('vi-VN') : value}
      </dd>
    </div>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  // Id sinh tự động: tiêu đề tiếng Việt có dấu cách nên không dùng được làm id cho aria-labelledby.
  const headingId = useId()
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="text-lg font-semibold">
        {title}
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{children}</dl>
    </section>
  )
}
