import { describe, expect, it } from 'vitest'
import { withoutQuickCheck } from './lessonText'

const CITE = '> Bài viết bám theo khung Chương trình giáo dục phổ thông 2018 môn Tin học.'

const LESSON = [
  '## Mở đầu',
  '',
  'Nội dung một.',
  '',
  '## Kiểm tra nhanh',
  '',
  '1. Câu một?',
  '2. Câu hai?',
  '',
  '**Gợi ý.** (1) Đáp án một. (2) Đáp án hai.',
  '',
  CITE,
].join('\n')

describe('withoutQuickCheck', () => {
  it('bỏ từ tiêu đề "Kiểm tra nhanh" tới hết câu hỏi và "Gợi ý", giữ nội dung trước và đoạn trích dẫn nguồn', () => {
    const result = withoutQuickCheck(LESSON)

    expect(result).not.toContain('Kiểm tra nhanh')
    expect(result).not.toContain('Câu một')
    expect(result).not.toContain('Gợi ý')
    expect(result).not.toContain('Đáp án một')
    expect(result).toContain('## Mở đầu')
    expect(result).toContain('Nội dung một.')
    expect(result).toContain(CITE)
  })

  it('không tìm thấy mục thì trả nguyên bài', () => {
    const md = '## Mở đầu\n\nNội dung.\n\n' + CITE
    expect(withoutQuickCheck(md)).toBe(md)
  })

  it('dòng "## Kiểm tra nhanh" nằm trong khối code không phải tiêu đề: trả nguyên bài', () => {
    const md = ['## Cách viết', '', '```markdown', '## Kiểm tra nhanh', '1. Câu trong ví dụ', '```', '', CITE].join('\n')
    expect(withoutQuickCheck(md)).toBe(md)
  })

  it('dấu ## trong khối code của mục không kết thúc mục sớm; tiêu đề thật vẫn bị bỏ', () => {
    const md = [
      '## Ví dụ',
      '',
      '```',
      '## Kiểm tra nhanh',
      '```',
      '',
      '## Kiểm tra nhanh',
      '',
      '1. Câu thật?',
      '',
      '```',
      '## không phải tiêu đề',
      '> không phải trích dẫn',
      '```',
      '',
      '**Gợi ý.** Đáp án thật.',
      '',
      CITE,
    ].join('\n')

    const result = withoutQuickCheck(md)

    expect(result).toContain('## Kiểm tra nhanh') // dòng trong khối code của "Ví dụ" còn nguyên
    expect(result).not.toContain('Câu thật')
    expect(result).not.toContain('không phải tiêu đề')
    expect(result).not.toContain('Đáp án thật')
    expect(result).toContain(CITE)
    expect(result.match(/## Kiểm tra nhanh/g)).toHaveLength(1)
  })

  it('mục không có trích dẫn phía sau thì dừng ở tiêu đề kế tiếp', () => {
    const md = ['## Kiểm tra nhanh', '', '1. Câu?', '', '## Phụ lục', '', 'Giữ lại.'].join('\n')
    const result = withoutQuickCheck(md)
    expect(result).not.toContain('Câu?')
    expect(result).toContain('## Phụ lục')
    expect(result).toContain('Giữ lại.')
  })

  it('xuống dòng kiểu Windows (CRLF) vẫn nhận ra mục', () => {
    const result = withoutQuickCheck(LESSON.replace(/\n/g, '\r\n'))
    expect(result).not.toContain('Câu một')
    expect(result).toContain(CITE)
  })
})
