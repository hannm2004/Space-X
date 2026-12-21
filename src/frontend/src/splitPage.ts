export type Section = { title: string; body: string }

// Tách trang Markdown thành lời mở đầu và các mục theo tiêu đề cấp 2.
export function splitPage(markdown: string): { intro: string; sections: Section[] } {
  const [intro, ...parts] = markdown.split(/^## /m)
  const sections = parts.map((part) => {
    const [title, ...rest] = part.split('\n')
    return { title: title.trim(), body: rest.join('\n').trim() }
  })
  return { intro: intro.trim(), sections }
}
