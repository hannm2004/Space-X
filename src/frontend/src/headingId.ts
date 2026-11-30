// Id của mỗi tiêu đề trong nội dung Markdown, để liên kết thẳng tới một mục. Cùng quy tắc với HeadingAnchors ở backend
// (chatbot dựng đường dẫn trích dẫn theo id này). Tiền tố "muc-" để không trùng id của khung trang (ví dụ "noi-dung").
export function headingId(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug === '' ? 'muc' : `muc-${slug}`
}

// Nút của cây HTML (hast) mà react-markdown dựng; chỉ khai báo phần dùng tới.
type HastNode = {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

function textOf(node: HastNode): string {
  return node.type === 'text' ? (node.value ?? '') : (node.children ?? []).map(textOf).join('')
}

// Plugin rehype: gắn id cho h1–h6 theo thứ tự xuất hiện; tiêu đề trùng nhau được thêm số.
export function rehypeHeadingIds() {
  return (tree: unknown) => {
    const seen = new Map<string, number>()
    function visit(node: HastNode) {
      if (node.type === 'element' && /^h[1-6]$/.test(node.tagName ?? '')) {
        const base = headingId(textOf(node))
        const count = (seen.get(base) ?? 0) + 1
        seen.set(base, count)
        node.properties = { ...node.properties, id: count === 1 ? base : `${base}-${count}` }
      }
      node.children?.forEach(visit)
    }
    visit(tree as HastNode)
  }
}
