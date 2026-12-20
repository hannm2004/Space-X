// Tiêu đề một mục lớn: tiêu đề căn giữa, vạch màu ngắn và một dòng mô tả.
export default function SectionHeading({ id, title, subtitle }: { id: string; title: string; subtitle?: string }) {
  return (
    <div className="text-center">
      <h2 id={id} className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {title}
      </h2>
      <span aria-hidden="true" className="mx-auto mt-3 block h-1 w-14 rounded-full bg-highlight" />
      {subtitle && <p className="mx-auto mt-3 max-w-2xl text-muted">{subtitle}</p>}
    </div>
  )
}
