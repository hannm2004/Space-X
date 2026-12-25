import { headingId } from './headingId'

// Bài viết thường mở đầu bằng "# Tên bài"; tên bài đã là h1 của trang nên bỏ dòng trùng đó để không lặp tiêu đề.
// Id của các tiêu đề còn lại (muc-...) được tính trên phần nội dung sau khi bỏ dòng này, nên mọi nơi cần biết id
// (trang bài, test dữ liệu câu hỏi) phải dùng đúng hàm này.
export function withoutLeadingTitle(contentMd: string, title: string): string {
  const match = /^\s*#[ \t]+(.+?)[ \t]*(?:\r?\n|$)/.exec(contentMd)
  if (match && match[1].normalize('NFC') === title.trim().normalize('NFC')) {
    return contentMd.slice(match[0].length)
  }
  return contentMd
}

const FENCE = /^\s*(```|~~~)/
const QUICK_CHECK_HEADING = /^##[ \t]+Kiểm tra nhanh[ \t]*#*[ \t]*$/

// Bài có trắc nghiệm riêng (lessonActivities) không hiện mục "## Kiểm tra nhanh" của Markdown: các câu hỏi trùng nhau và
// dòng "Gợi ý" lộ luôn đáp án ngay trên bài trắc nghiệm. Chỉ ẩn ở giao diện; Markdown trong seed và nguồn của trợ lý AI không đổi.
// Bỏ từ tiêu đề tới hết câu hỏi và "Gợi ý", dừng ở đoạn trích dẫn nguồn ("> ...") hoặc tiêu đề kế tiếp để giữ lại hai thứ đó.
// Dòng nằm trong khối code không được tính là tiêu đề hay trích dẫn. Không thấy mục thì trả nguyên bài.
export function withoutQuickCheck(contentMd: string): string {
  const lines = contentMd.split(/\r?\n/)
  let inFence = false
  let start = -1
  let end = lines.length
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (FENCE.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    if (start < 0) {
      if (QUICK_CHECK_HEADING.test(line.normalize('NFC'))) start = i
    } else if (/^>/.test(line) || /^#{1,6}[ \t]/.test(line)) {
      end = i
      break
    }
  }
  if (start < 0) return contentMd
  return [...lines.slice(0, start), ...lines.slice(end)].join('\n')
}

export type LessonSection = { id: string; text: string }

// Mục "Kiểm tra ngắn" ở danh sách mục trỏ tới khung trắc nghiệm. Dùng id của tiêu đề "Kiểm tra nhanh" cũ (đã ẩn) để
// liên kết và trích dẫn của trợ lý AI trỏ tới mục này vẫn cuộn đúng chỗ.
export const QUIZ_SECTION: LessonSection = { id: 'muc-kiem-tra-nhanh', text: 'Kiểm tra ngắn' }

// Các mục chính (# và ##) của bài để làm danh sách "Trong bài này". Id tính đúng như rehypeHeadingIds: mọi tiêu đề
// (cả cấp thấp) đều tham gia đánh số khi trùng tên; dấu # trong khối code không phải tiêu đề. Chữ bỏ ký hiệu đậm,
// nghiêng, code và địa chỉ liên kết cho khớp chữ hiển thị.
export function lessonSections(contentMd: string): LessonSection[] {
  const seen = new Map<string, number>()
  const sections: LessonSection[] = []
  let inFence = false
  for (const line of contentMd.split(/\r?\n/)) {
    if (FENCE.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/.exec(line)
    if (!match) continue
    const text = match[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '')
    const base = headingId(text)
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    if (match[1].length <= 2) sections.push({ id: count === 1 ? base : `${base}-${count}`, text })
  }
  return sections
}
