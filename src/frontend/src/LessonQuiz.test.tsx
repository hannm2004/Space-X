import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import LessonQuiz from './LessonQuiz'
import type { QuizQuestion } from './lessonActivities'

const QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    prompt: 'Bảng có bao nhiêu trường?',
    options: ['2', '3', '4', '5'],
    answer: 2,
    explanation: 'Mỗi cột là một trường nên có 4 trường.',
    sectionId: 'muc-bang',
  },
  {
    id: 'q2',
    prompt: 'Khóa chính có đặc điểm nào?',
    options: ['Luôn là chữ', 'Không trùng ở mọi bản ghi', 'Luôn dài nhất', 'Nằm cột đầu'],
    answer: 1,
    explanation: 'Khóa chính không trùng giá trị ở mọi bản ghi.',
    sectionId: 'muc-khoa',
  },
  {
    id: 'q3',
    prompt: 'Một hàng dữ liệu gọi là gì?',
    options: ['Bản ghi', 'Trường', 'Bảng', 'Khóa'],
    answer: 0,
    explanation: 'Mỗi hàng là một bản ghi.',
    sectionId: 'muc-bang',
  },
]

function renderQuiz(onStatusChange = vi.fn()) {
  render(
    <MemoryRouter>
      <LessonQuiz questions={QUESTIONS} onStatusChange={onStatusChange} />
    </MemoryRouter>,
  )
  return onStatusChange
}

function question(n: number) {
  return screen.getAllByRole('group')[n - 1]
}

function choose(n: number, optionText: string) {
  fireEvent.click(within(question(n)).getByRole('radio', { name: optionText }))
}

function check(n: number) {
  fireEvent.click(within(question(n)).getByRole('button', { name: 'Kiểm tra' }))
}

describe('LessonQuiz', () => {
  it('có tiêu đề "Tự kiểm tra", mỗi câu là một nhóm có tên (fieldset + legend) với 4 nút chọn cùng tên', () => {
    renderQuiz()

    expect(screen.getByRole('heading', { name: 'Tự kiểm tra' })).not.toBeNull()
    const groups = screen.getAllByRole('group')
    expect(groups).toHaveLength(3)
    expect(screen.getByRole('group', { name: /Bảng có bao nhiêu trường\?/ })).not.toBeNull()
    for (const group of groups) {
      const radios = within(group).getAllByRole('radio') as HTMLInputElement[]
      expect(radios).toHaveLength(4)
      expect(new Set(radios.map((r) => r.name)).size).toBe(1) // cùng một nhóm: mũi tên đổi lựa chọn trong nhóm
      expect(radios[0].name).not.toBe('')
    }
    // Hai câu khác nhau không dùng chung tên nhóm, nếu không chọn câu này sẽ bỏ chọn câu kia.
    const names = groups.map((g) => (within(g).getAllByRole('radio')[0] as HTMLInputElement).name)
    expect(new Set(names).size).toBe(3)
  })

  it('nút "Kiểm tra" chưa bật khi chưa chọn lựa chọn nào', () => {
    renderQuiz()

    const button = within(question(1)).getByRole('button', { name: 'Kiểm tra' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    choose(1, '4')
    expect(button.disabled).toBe(false)
  })

  it('chọn đúng: báo "Đúng" bằng chữ, có giải thích, khóa lại lựa chọn và có liên kết "Xem lại mục này" tới đúng mục', () => {
    renderQuiz()

    choose(1, '4')
    check(1)

    const result = within(question(1)).getByRole('status')
    expect(result.textContent).toContain('✓ Đúng')
    expect(result.textContent).toContain('Mỗi cột là một trường nên có 4 trường.')
    const link = within(question(1)).getByRole('link', { name: 'Xem lại mục này' })
    expect(link.getAttribute('href')).toBe('/#muc-bang')
    for (const radio of within(question(1)).getAllByRole('radio') as HTMLInputElement[]) expect(radio.disabled).toBe(true)
    expect(within(question(1)).queryByRole('button', { name: 'Kiểm tra' })).toBeNull()
  })

  it('chọn sai: báo "Chưa đúng" bằng chữ, nói rõ đáp án đúng và có giải thích', () => {
    renderQuiz()

    choose(2, 'Luôn là chữ')
    check(2)

    const result = within(question(2)).getByRole('status')
    expect(result.textContent).toContain('✗ Chưa đúng')
    expect(result.textContent).toContain('Đáp án đúng: Không trùng ở mọi bản ghi')
    expect(result.textContent).toContain('Khóa chính không trùng giá trị ở mọi bản ghi.')
    expect(within(question(2)).getByRole('link', { name: 'Xem lại mục này' }).getAttribute('href')).toBe('/#muc-khoa')
  })

  it('kết quả mỗi câu nằm trong vùng thông báo (role=status) có sẵn từ đầu, để trình đọc màn hình đọc được khi nó đổi', () => {
    renderQuiz()

    const region = within(question(1)).getByRole('status')
    expect(region.textContent).toBe('')
    choose(1, '4')
    check(1)
    expect(within(question(1)).getByRole('status')).toBe(region)
    expect(region.textContent).toContain('Đúng')
  })

  it('chưa trả lời hết thì chưa có tổng kết; trả lời hết thì hiện "Đúng x/3"', () => {
    renderQuiz()

    choose(1, '4')
    check(1)
    choose(2, 'Luôn là chữ')
    check(2)
    expect(screen.queryByText(/^Đúng \d\/3/)).toBeNull()

    choose(3, 'Bản ghi')
    check(3)

    expect(screen.getByText('Đúng 2/3')).not.toBeNull()
  })

  it('báo tiến độ trả lời cho trang bài (đã trả lời bao nhiêu trên tổng số) mỗi khi đổi', () => {
    const onStatusChange = renderQuiz()

    expect(onStatusChange).toHaveBeenLastCalledWith({ answered: 0, total: 3 })
    choose(1, '2') // sai cũng tính là đã trả lời
    check(1)
    expect(onStatusChange).toHaveBeenLastCalledWith({ answered: 1, total: 3 })
    choose(2, 'Không trùng ở mọi bản ghi')
    check(2)
    expect(onStatusChange).toHaveBeenLastCalledWith({ answered: 2, total: 3 })
  })

  it('"Làm lại" xóa mọi câu trả lời, bỏ tổng kết và báo lại 0/3', () => {
    const onStatusChange = renderQuiz()
    choose(1, '4')
    check(1)
    choose(2, 'Luôn là chữ')
    check(2)
    choose(3, 'Trường')
    check(3)
    expect(screen.getByText('Đúng 1/3')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }))

    expect(screen.queryByText(/^Đúng \d\/3/)).toBeNull()
    for (const radio of screen.getAllByRole('radio') as HTMLInputElement[]) {
      expect(radio.disabled).toBe(false)
      expect(radio.checked).toBe(false)
    }
    for (const region of screen.getAllByRole('status')) expect(region.textContent).toBe('')
    expect(screen.queryByRole('button', { name: 'Làm lại' })).toBeNull()
    expect(onStatusChange).toHaveBeenLastCalledWith({ answered: 0, total: 3 })
  })
})

describe('LessonQuiz — hỏi trợ lý và điểm', () => {
  function renderWithAsk() {
    const onAsk = vi.fn()
    const onScoreChange = vi.fn()
    render(
      <MemoryRouter>
        <LessonQuiz questions={QUESTIONS} onAsk={onAsk} onScoreChange={onScoreChange} />
      </MemoryRouter>,
    )
    return { onAsk, onScoreChange }
  }

  it('câu làm sai có nút "Hỏi trợ lý": gọi onAsk với câu hỏi điền sẵn gồm đề, lựa chọn của mình và đáp án đúng', () => {
    const { onAsk } = renderWithAsk()
    choose(1, '3')
    check(1)

    fireEvent.click(within(question(1)).getByRole('button', { name: 'Hỏi trợ lý về câu này' }))

    expect(onAsk).toHaveBeenCalledTimes(1)
    const text = onAsk.mock.calls[0][0] as string
    expect(text).toContain('Bảng có bao nhiêu trường?')
    expect(text).toContain('"3"')
    expect(text).toContain('"4"')
    expect(text.length).toBeLessThanOrEqual(400)
  })

  it('không có nút "Hỏi trợ lý" trước khi kiểm hoặc khi trả lời đúng', () => {
    renderWithAsk()
    expect(screen.queryByRole('button', { name: /Hỏi trợ lý/ })).toBeNull()

    choose(1, '4')
    check(1)

    expect(screen.queryByRole('button', { name: /Hỏi trợ lý/ })).toBeNull()
  })

  it('không truyền onAsk thì không hiện nút (bài dùng lẻ vẫn chạy)', () => {
    renderQuiz()
    choose(1, '3')
    check(1)

    expect(screen.queryByRole('button', { name: /Hỏi trợ lý/ })).toBeNull()
  })

  it('đề và đáp án dài vẫn cho ra câu hỏi không quá 400 ký tự', () => {
    const dai = 'x'.repeat(300)
    const q: QuizQuestion = { ...QUESTIONS[0], prompt: dai, options: [dai, dai, dai, dai], answer: 1 }
    const onAsk = vi.fn()
    render(
      <MemoryRouter>
        <LessonQuiz questions={[q]} onAsk={onAsk} />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getAllByRole('radio')[0])
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra' }))

    fireEvent.click(screen.getByRole('button', { name: 'Hỏi trợ lý về câu này' }))

    expect((onAsk.mock.calls[0][0] as string).length).toBeLessThanOrEqual(400)
  })

  it('báo số câu đúng qua onScoreChange (không đổi dạng của onStatusChange)', () => {
    const { onScoreChange } = renderWithAsk()

    choose(1, '4')
    check(1)
    choose(2, 'Luôn là chữ')
    check(2)

    expect(onScoreChange).toHaveBeenLastCalledWith(1)
  })
})
