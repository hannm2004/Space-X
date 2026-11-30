import { Link, useParams } from 'react-router'
import { SECONDARY } from '../buttons'
import MarkdownContent from '../MarkdownContent'
import { ARTICLES } from '../newsData'
import { formatDate } from '../newsDate'
import PageBanner from '../PageBanner'

export default function ArticlePage() {
  const { articleSlug } = useParams()
  const article = ARTICLES.find((item) => item.slug === articleSlug)
  const back = (
    <Link to="/tin-tuc" className={SECONDARY}>
      <span aria-hidden="true">← </span>Tất cả tin tức
    </Link>
  )

  if (!article) {
    return (
      <>
        <h1 className="text-4xl font-bold tracking-tight">Không tìm thấy bài viết</h1>
        <div className="mt-6">{back}</div>
      </>
    )
  }
  return (
    <>
      <PageBanner title={article.title} subtitle={`${article.tag} · ${formatDate(article.date)}`} />
      <div className="mx-auto mt-8 max-w-3xl">
        {back}
        <article className="mt-4 rounded-xl border border-line bg-surface px-5 pb-8 pt-2 shadow-card sm:px-8">
          <MarkdownContent source={article.body} />
          <p className="mt-8 border-t border-line pt-4 text-sm text-muted">
            Bài viết mẫu của đồ án sinh viên; trung tâm SPACE-X là hư cấu.
          </p>
        </article>
      </div>
    </>
  )
}
