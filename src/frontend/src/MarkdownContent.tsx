import type { ReactNode } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import CodeBlock from './CodeBlock'
import { rehypeHeadingIds } from './headingId'

// Chỉ nhận ảnh do chính hệ thống lưu (/api/images/{id}). Ảnh từ trang ngoài có thể dùng để theo dõi người học.
const OWN_IMAGE = /^\/api\/images\/\d+$/

// Tiêu đề của bài là h1 của trang, nên tiêu đề trong nội dung hạ một bậc (# thành h2, ## thành h3...).
function heading(Tag: 'h2' | 'h3' | 'h4' | 'h5' | 'h6', className: string) {
  return function Heading({ children, id }: { children?: ReactNode; id?: string }) {
    // scroll-mt: cuộn tới mục thì chừa chỗ cho thanh đầu trang dính.
    return (
      <Tag id={id} className={`scroll-mt-40 ${className}`}>
        {children}
      </Tag>
    )
  }
}

const components: Components = {
  h1: heading('h2', 'mt-12 text-3xl font-bold tracking-tight'),
  h2: heading('h3', 'mt-10 border-t border-line pt-6 text-2xl font-bold tracking-tight'),
  h3: heading('h4', 'mt-8 text-xl font-bold'),
  h4: heading('h5', 'mt-6 font-semibold'),
  h5: heading('h6', 'mt-4 font-semibold'),
  h6: heading('h6', 'mt-4 font-semibold'),
  p: ({ children }) => <p className="mt-4 leading-[1.75]">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-1.5 pl-6 marker:text-accent">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 list-decimal space-y-1.5 pl-6 marker:font-semibold marker:text-accent">{children}</ol>,
  blockquote: ({ children }) => (
    <blockquote className="mt-6 rounded-r-lg border-l-4 border-accent bg-sunken px-5 py-1 text-muted">{children}</blockquote>
  ),
  pre: ({ children, node }) => {
    // Khối mã luôn là <pre><code>: lấy chữ và tên ngôn ngữ (class language-...) từ cây HTML để sao chép.
    const code = node?.children[0]
    const element = code?.type === 'element' ? code : undefined
    const text = element?.children.map((child) => (child.type === 'text' ? child.value : '')).join('') ?? ''
    const names = element?.properties.className
    const language = Array.isArray(names) ? String(names[0] ?? '').replace('language-', '') : ''
    return (
      <CodeBlock language={language} code={text}>
        {children}
      </CodeBlock>
    )
  },
  code: ({ children }) => (
    <code className="rounded border border-line bg-sunken px-1 py-0.5 font-mono text-[0.9em]">{children}</code>
  ),
  table: ({ children }) => (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-line bg-sunken px-3 py-2 text-sm font-semibold">{children}</th>
  ),
  td: ({ children }) => <td className="border border-line px-3 py-2">{children}</td>,
  hr: () => <hr className="my-10 border-line" />,
  a: ({ href, children }) => {
    // react-markdown đã bỏ địa chỉ javascript:/data:, khi đó href rỗng và chỉ giữ chữ.
    if (!href) return <span>{children}</span>
    const external = /^https?:\/\//i.test(href)
    return (
      <a
        href={href}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className="link"
      >
        {children}
      </a>
    )
  },
  img: ({ src, alt }) => {
    if (typeof src === 'string' && OWN_IMAGE.test(src)) {
      return <img src={src} alt={alt ?? ''} loading="lazy" className="mt-5 h-auto max-w-full rounded-lg border border-line" />
    }
    return <span className="italic text-muted">{alt}</span>
  },
}

// Hiển thị nội dung bài (Markdown) an toàn: HTML nhúng không được dựng thành phần tử, địa chỉ nguy hiểm bị bỏ.
export default function MarkdownContent({ source }: { source: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHeadingIds]} components={components}>
      {source}
    </Markdown>
  )
}
