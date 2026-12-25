// @vitest-environment node
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { headingId } from './headingId'
import { LESSON_ACTIVITIES, getLessonActivity } from './lessonActivities'
import { withoutLeadingTitle, withoutQuickCheck } from './lessonText'

// Đọc thẳng dữ liệu mẫu của repo để biết slug và nội dung bài thật: câu hỏi phải bám đúng bài đang có.
const SEED = new URL('../../../seed/', import.meta.url)
const lessons = JSON.parse(readFileSync(new URL('lessons.json', SEED), 'utf-8')) as {
  courseSlug: string
  slug: string
  title: string
  file: string
}[]

function bodyOf(slug: string): string {
  const lesson = lessons.find((l) => l.slug === slug)
  if (!lesson) throw new Error(`Không có bài ${slug}`)
  const md = readFileSync(new URL(`lessons/${lesson.file}`, SEED), 'utf-8')
  // Trang bài bỏ dòng "# Tên bài" trùng tên bài và (khi bài có trắc nghiệm) mục "Kiểm tra nhanh" trước khi dựng, nên id
  // tiêu đề tính trên đúng phần người học thấy.
  return withoutQuickCheck(withoutLeadingTitle(md, lesson.title))
}

// Id của mọi tiêu đề trong Markdown, đúng quy tắc của rehypeHeadingIds: bỏ qua dấu # trong khối mã, trùng thì thêm số.
function headingIdsOf(markdown: string): string[] {
  const seen = new Map<string, number>()
  const ids: string[] = []
  let inFence = false
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = /^#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$/.exec(line)
    if (!match) continue
    const base = headingId(match[1].replace(/[*_`]/g, ''))
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    ids.push(count === 1 ? base : `${base}-${count}`)
  }
  return ids
}

const entries = Object.entries(LESSON_ACTIVITIES)

describe('lessonActivities — bài tin-hoc-11', () => {
  it('có đủ năm bài của khóa tin-hoc-11', () => {
    const slugs = lessons.filter((l) => l.courseSlug === 'tin-hoc-11').map((l) => l.slug)
    expect(slugs).toHaveLength(5)
    for (const slug of slugs) expect(getLessonActivity(slug), slug).toBeDefined()
  })

  it('bài chưa có dữ liệu thì trả undefined để trang bài chạy như cũ', () => {
    expect(getLessonActivity('viet-ham-trong-python')).toBeUndefined()
    expect(getLessonActivity('')).toBeUndefined()
  })
})

describe.each(entries)('lessonActivities — %s', (slug, activity) => {
  it('slug có trong lessons.json', () => {
    expect(lessons.some((l) => l.slug === slug)).toBe(true)
  })

  it('có 2–3 mục tiêu, đúng 3 điều cần nhớ, đúng 3 câu hỏi, không dòng rỗng', () => {
    expect(activity.objectives.length).toBeGreaterThanOrEqual(2)
    expect(activity.objectives.length).toBeLessThanOrEqual(3)
    expect(activity.takeaways).toHaveLength(3)
    expect(activity.questions).toHaveLength(3)
    for (const text of [...activity.objectives, ...activity.takeaways]) expect(text.trim()).not.toBe('')
  })

  it('mỗi câu có 4 lựa chọn khác nhau, đáp án nằm trong lựa chọn, có giải thích', () => {
    for (const q of activity.questions) {
      expect(q.prompt.trim(), q.id).not.toBe('')
      expect(q.options, q.id).toHaveLength(4)
      for (const option of q.options) expect(option.trim(), q.id).not.toBe('')
      const normalized = q.options.map((o) => o.trim().toLowerCase())
      expect(new Set(normalized).size, `${q.id}: lựa chọn trùng nhau`).toBe(4)
      expect(Number.isInteger(q.answer), q.id).toBe(true)
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0)
      expect(q.answer, q.id).toBeLessThan(4)
      expect(q.explanation.trim().length, `${q.id}: giải thích quá ngắn`).toBeGreaterThan(20)
    }
  })

  it('phần hiển thị không còn mục "Kiểm tra nhanh" hay dòng "Gợi ý" (tránh lộ đáp án), nhưng còn trích dẫn nguồn', () => {
    const body = bodyOf(slug)
    expect(body).not.toMatch(/^#{1,6}[ \t]+Kiểm tra nhanh/m)
    expect(body).not.toContain('**Gợi ý.**')
    expect(body).toMatch(/^> Bài viết bám theo khung/m)
  })

  it('sectionId trỏ tới một tiêu đề có thật trong Markdown của bài (và không phải mục "Kiểm tra nhanh")', () => {
    const ids = headingIdsOf(bodyOf(slug))
    for (const q of activity.questions) {
      expect(ids, `${q.id} → ${q.sectionId}`).toContain(q.sectionId)
      expect(q.sectionId, q.id).not.toBe('muc-kiem-tra-nhanh')
    }
  })
})

describe('lessonActivities — toàn bộ', () => {
  const all = entries.flatMap(([, a]) => a.questions)

  it('mã câu hỏi và nội dung câu hỏi không trùng giữa các bài', () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length)
    expect(new Set(all.map((q) => q.prompt.trim())).size).toBe(all.length)
  })

  it('đáp án không dồn vào một vị trí (tránh người học đoán theo thứ tự)', () => {
    const positions = new Set(all.map((q) => q.answer))
    expect(positions.size).toBeGreaterThanOrEqual(3)
    for (let position = 0; position < 4; position++) {
      expect(all.filter((q) => q.answer === position).length).toBeLessThanOrEqual(Math.ceil(all.length / 2))
    }
  })
})

describe('lessonActivities — độ dài phương án', () => {
  const all = entries.flatMap(([, a]) => a.questions)
  const longestIsCorrect = (q: (typeof all)[number]) =>
    q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length)

  it('phương án đúng không luôn là phương án dài nhất (không để người học đoán theo độ dài)', () => {
    const count = all.filter(longestIsCorrect).length
    expect(count, `${count}/${all.length} câu có đáp án đúng dài nhất`).toBeLessThanOrEqual(4)
  })

  it('không bài nào có cả ba đáp án đúng đều là phương án dài nhất', () => {
    for (const [slug, activity] of entries) {
      expect(activity.questions.every(longestIsCorrect), slug).toBe(false)
    }
  })

  it('đáp án đúng không dài hơn phương án dài nhất khác quá 25%', () => {
    for (const q of all) {
      const longestOther = Math.max(...q.options.filter((_, i) => i !== q.answer).map((o) => o.length))
      expect(q.options[q.answer].length, q.id).toBeLessThanOrEqual(Math.ceil(longestOther * 1.25))
    }
  })
})

describe('lessonText — withoutLeadingTitle', () => {
  it('chỉ bỏ dòng # đầu khi trùng tên bài', () => {
    expect(withoutLeadingTitle('# Tên bài\n\nNội dung', 'Tên bài')).toBe('\nNội dung')
    expect(withoutLeadingTitle('# Khác\n\nNội dung', 'Tên bài')).toBe('# Khác\n\nNội dung')
  })
})
