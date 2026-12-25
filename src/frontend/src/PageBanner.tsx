import type { ReactNode } from 'react'

// Dải tiêu đề tràn viền ở đầu các trang công khai.
export default function PageBanner({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="full-bleed -mt-8 border-b border-line bg-accent-soft py-8 sm:-mt-10 sm:py-10">
      <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-2 max-w-2xl text-muted">{subtitle}</p>}
      {children}
    </div>
  )
}
