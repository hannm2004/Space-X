import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { headingId } from '../headingId'
import LoadError from '../LoadError'
import MarkdownContent from '../MarkdownContent'
import PageBanner from '../PageBanner'
import { fetchSitePage } from '../siteApi'
import { useLoad } from '../useLoad'

// Tiêu đề cấp 2 của trang làm mục lục.
function sections(markdown: string) {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.slice(3).trim())
    .map((title) => ({ title, id: headingId(title) }))
}

export default function SitePage({ slug }: { slug: string }) {
  const { pathname, hash } = useLocation()
  const { state, reload } = useLoad(() => fetchSitePage(slug), slug)

  // Nội dung tải sau khi trang mở nên trình duyệt không tự cuộn tới #mục.
  useEffect(() => {
    if (state.kind === 'ok' && hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [state.kind, hash])

  if (state.kind === 'loading') return <p className="text-muted">Đang tải...</p>
  if (state.kind === 'error') return <LoadError message="Không tải được trang." onRetry={reload} />

  const page = state.data
  return (
    <>
      <PageBanner title={page.title} />
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="Mục lục" className="rounded-xl border border-line bg-surface p-4 shadow-card lg:sticky lg:top-40">
          <p className="eyebrow">Trên trang này</p>
          <ul className="mt-2 space-y-1">
            {sections(page.contentMd).map((section) => (
              <li key={section.id}>
                <Link to={`${pathname}#${section.id}`} className="block rounded-md px-2 py-1.5 text-sm hover:bg-sunken hover:text-accent">
                  {section.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="min-w-0 rounded-xl border border-line bg-surface px-5 pb-8 pt-2 shadow-card sm:px-8">
          <MarkdownContent source={page.contentMd} />
        </article>
      </div>
    </>
  )
}
