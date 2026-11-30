import type { ReactNode } from 'react'

// Dải tiêu đề tràn viền ở đầu các trang công khai.
export default function PageBanner({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="full-bleed brand-surface -mt-8 py-8 text-center sm:-mt-10 sm:py-10">
      <h1 className="mx-auto max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      {subtitle && <p className="mx-auto mt-2 max-w-2xl text-on-brand-muted">{subtitle}</p>}
      {children}
    </div>
  )
}
