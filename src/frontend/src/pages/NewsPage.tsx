import { Link } from 'react-router'
import { ARTICLES } from '../newsData'
import { formatDate } from '../newsDate'
import PageBanner from '../PageBanner'

const NEWEST_FIRST = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date))

// Dải màu đầu mỗi thẻ, xoay vòng để các bài cạnh nhau khác màu.
const BANDS = ['from-[#0b3d91] to-[#1d6fe0]', 'from-[#064e4a] to-[#0d8f7e]', 'from-[#8a2c0b] to-[#e26f12]', 'from-[#3b1d8f] to-[#7c4dff]', 'from-[#831843] to-[#d6246f]']

export default function NewsPage() {
  return (
    <>
      <PageBanner title="Tin tức" subtitle="Bài viết mẫu của đồ án về học tin học, an toàn thông tin và cách dùng Space-X." />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {NEWEST_FIRST.map((article, index) => (
          <li key={article.slug}>
            <Link
              to={`/tin-tuc/${article.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card transition hover:-translate-y-1 hover:border-accent hover:shadow-lift"
            >
              <span className={`flex h-28 items-end bg-linear-to-br p-4 ${BANDS[index % BANDS.length]}`}>
                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white">{article.tag}</span>
              </span>
              <span className="flex flex-1 flex-col p-4">
                <span className="text-sm text-muted">{formatDate(article.date)}</span>
                <h2 className="mt-1 text-lg font-bold leading-snug group-hover:text-accent">{article.title}</h2>
                <span className="mt-2 text-sm text-muted">{article.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
