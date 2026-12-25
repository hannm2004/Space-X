/// <reference types="node" />
import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { lessonSections, QUIZ_SECTION, withoutLeadingTitle, withoutQuickCheck } from './lessonText'
import MarkdownContent from './MarkdownContent'

describe('lessonSections', () => {
  it('lấy các mục chính (# và ##) theo thứ tự, kèm id đúng quy tắc của trang', () => {
    const md = '## Mở đầu\n\nChữ.\n\n### Chi tiết nhỏ\n\n## Cách **làm** `nhanh`\n\n## Mở đầu\n'

    expect(lessonSections(md)).toEqual([
      { id: 'muc-mo-dau', text: 'Mở đầu' },
      { id: 'muc-cach-lam-nhanh', text: 'Cách làm nhanh' },
      { id: 'muc-mo-dau-2', text: 'Mở đầu' },
    ])
  })

  it('dấu # trong khối code không phải tiêu đề, nhưng vẫn không làm lệch số thứ tự id trùng', () => {
    const md = ['## Ví dụ', '', '```python', '# chú thích', '## Ví dụ', '```', '', '## Ví dụ'].join('\n')

    expect(lessonSections(md).map((s) => s.id)).toEqual(['muc-vi-du', 'muc-vi-du-2'])
  })

  it('tiêu đề cấp thấp (###) vẫn được tính khi đánh số id trùng nhưng không vào danh sách mục', () => {
    const md = '### Ví dụ\n\n## Ví dụ\n'

    expect(lessonSections(md)).toEqual([{ id: 'muc-vi-du-2', text: 'Ví dụ' }])
  })

  it('bài không có tiêu đề thì danh sách rỗng', () => {
    expect(lessonSections('Chỉ có chữ.')).toEqual([])
  })

  it('mục trắc nghiệm có id cố định trùng id của tiêu đề "Kiểm tra nhanh"', () => {
    expect(QUIZ_SECTION).toEqual({ id: 'muc-kiem-tra-nhanh', text: 'Kiểm tra ngắn' })
  })
})

// So với kết quả dựng thật: id ở danh sách mục phải đúng id mà MarkdownContent gắn lên tiêu đề, nếu không liên kết sẽ hỏng.
describe('lessonSections — khớp id thật khi dựng 5 bài tin-hoc-11', () => {
  // Vitest chạy ở src/frontend; môi trường jsdom làm import.meta.url không còn là đường dẫn tệp.
  const SEED = resolve(process.cwd(), '../../seed')
  const lessons = (
    JSON.parse(readFileSync(resolve(SEED, 'lessons.json'), 'utf-8')) as {
      courseSlug: string
      title: string
      file: string
    }[]
  ).filter((l) => l.courseSlug === 'tin-hoc-11')

  it('có đủ 5 bài để so', () => {
    expect(lessons).toHaveLength(5)
  })

  it.each(lessons.map((l) => [l.title, l] as const))('%s', (_title, lesson) => {
    const md = readFileSync(resolve(SEED, 'lessons', lesson.file), 'utf-8')
    for (const body of [withoutLeadingTitle(md, lesson.title), withoutQuickCheck(withoutLeadingTitle(md, lesson.title))]) {
      const { container, unmount } = render(<MarkdownContent source={body} />)
      const domIds = [...container.querySelectorAll('h2[id], h3[id]')].map((el) => el.id)
      const sections = lessonSections(body)

      expect(sections.length).toBeGreaterThan(0)
      // Mọi mục trong danh sách có tiêu đề thật với đúng id và đúng chữ.
      for (const section of sections) {
        const element = container.querySelector(`[id="${section.id}"]`)
        expect(element, section.id).not.toBeNull()
        expect(element!.textContent, section.id).toBe(section.text)
      }
      expect(domIds.length).toBeGreaterThanOrEqual(sections.length)
      unmount()
    }
  })
})
