import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchLesson, recordProgress } from '../learningApi'
import { getLessonActivity } from '../lessonActivities'
import LessonPage from './LessonPage'

vi.mock('../learningApi', () => ({ fetchLesson: vi.fn(), recordProgress: vi.fn() }))

const fetchLessonMock = vi.mocked(fetchLesson)
const recordProgressMock = vi.mocked(recordProgress)

// Bài có dữ liệu câu hỏi trong lessonActivities (tra theo slug) và bài không có.
const WITH_QUIZ = {
  id: 3,
  slug: 'co-so-du-lieu-la-gi',
  title: 'Cơ sở dữ liệu là gì',
  summary: null,
  contentMd:
    '# Cơ sở dữ liệu là gì\n\n## Vấn đề của dữ liệu rời rạc\n\nNội dung một.\n\n## Bảng, trường, bản ghi\n\nNội dung hai.',
  course: { slug: 'tin-hoc-11', title: 'Tin học 11' },
  previous: null,
  next: null,
}
const WITHOUT_QUIZ = { ...WITH_QUIZ, id: 9, slug: 'viet-ham-trong-python', title: 'Viết hàm', contentMd: '# Viết hàm\n\nNội dung.' }

function renderLesson(slug: string) {
  return render(
    <MemoryRouter initialEntries={[`/bai/${slug}`]}>
      <Routes>
        <Route path="/bai/:lessonSlug" element={<LessonPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const scrollIntoViewMock = vi.fn()

beforeEach(() => {
  fetchLessonMock.mockReset()
  recordProgressMock.mockReset()
  recordProgressMock.mockImplementation((lessonId) => Promise.resolve({ lessonId, status: 'IN_PROGRESS' }))
  scrollIntoViewMock.mockReset()
  Element.prototype.scrollIntoView = scrollIntoViewMock as unknown as typeof Element.prototype.scrollIntoView
})

function answerAll() {
  const activity = getLessonActivity('co-so-du-lieu-la-gi')!
  const groups = screen.getAllByRole('group')
  activity.questions.forEach((q, i) => {
    fireEvent.click(within(groups[i]).getByRole('radio', { name: q.options[q.answer] }))
    fireEvent.click(within(groups[i]).getByRole('button', { name: 'Kiểm tra' }))
  })
}

// Bài thật kết thúc bằng mục "## Kiểm tra nhanh" (câu hỏi + "Gợi ý") rồi đoạn trích dẫn nguồn.
const CITE = '> Bài viết bám theo khung Chương trình giáo dục phổ thông 2018.'
const LONG_QUICK_CHECK = Array.from({ length: 800 }, (_, i) => `từ${i}`).join(' ')
function withQuickCheck(base: typeof WITH_QUIZ) {
  return {
    ...base,
    contentMd: `${base.contentMd}\n\n## Kiểm tra nhanh\n\n1. Câu hỏi cũ một?\n\n${LONG_QUICK_CHECK}\n\n**Gợi ý.** (1) Đáp án lộ ra.\n\n${CITE}`,
  }
}

describe('LessonPage — mục "Kiểm tra nhanh" của Markdown', () => {
  it('bài có trắc nghiệm: ẩn câu hỏi và "Gợi ý" cũ nhưng giữ đoạn trích dẫn nguồn', async () => {
    fetchLessonMock.mockResolvedValue(withQuickCheck(WITH_QUIZ))

    renderLesson('co-so-du-lieu-la-gi')

    await screen.findByRole('heading', { name: 'Tự kiểm tra' })
    expect(screen.queryByRole('heading', { name: 'Kiểm tra nhanh' })).toBeNull()
    expect(screen.queryByText(/Câu hỏi cũ một/)).toBeNull()
    expect(screen.queryByText(/Đáp án lộ ra/)).toBeNull()
    expect(screen.getByText(/Bài viết bám theo khung/)).not.toBeNull()
    expect(screen.getByText('Nội dung hai.')).not.toBeNull()
  })

  it('khung trắc nghiệm nhận id muc-kiem-tra-nhanh và nằm trước đoạn trích dẫn nguồn', async () => {
    fetchLessonMock.mockResolvedValue(withQuickCheck(WITH_QUIZ))

    renderLesson('co-so-du-lieu-la-gi')

    const heading = await screen.findByRole('heading', { name: 'Tự kiểm tra' })
    const frame = document.getElementById('muc-kiem-tra-nhanh')
    expect(frame).not.toBeNull()
    expect(frame!.contains(heading)).toBe(true)
    // Chỉ một phần tử mang id này: mục cũ đã ẩn nên không trùng id.
    expect(document.querySelectorAll('#muc-kiem-tra-nhanh')).toHaveLength(1)
  })

  it('trích dẫn của trợ lý trỏ #muc-kiem-tra-nhanh cuộn tới khung trắc nghiệm', async () => {
    fetchLessonMock.mockResolvedValue(withQuickCheck(WITH_QUIZ))

    render(
      <MemoryRouter initialEntries={['/bai/co-so-du-lieu-la-gi#muc-kiem-tra-nhanh']}>
        <Routes>
          <Route path="/bai/:lessonSlug" element={<LessonPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Tự kiểm tra' })
    await waitFor(() => expect(scrollIntoViewMock).toHaveBeenCalled())
    expect((scrollIntoViewMock.mock.contexts.at(-1) as HTMLElement).id).toBe('muc-kiem-tra-nhanh')
  })

  it('bài chưa có trắc nghiệm: giữ nguyên mục "Kiểm tra nhanh" của Markdown', async () => {
    fetchLessonMock.mockResolvedValue(withQuickCheck(WITHOUT_QUIZ))

    renderLesson('viet-ham-trong-python')

    expect(await screen.findByRole('heading', { name: 'Kiểm tra nhanh' })).not.toBeNull()
    expect(screen.getByText(/Câu hỏi cũ một/)).not.toBeNull()
    expect(screen.getByText(/Đáp án lộ ra/)).not.toBeNull()
    expect(screen.queryByRole('heading', { name: 'Tự kiểm tra' })).toBeNull()
  })

  it('thời gian đọc tính theo phần thật sự hiển thị', async () => {
    fetchLessonMock.mockResolvedValue(withQuickCheck(WITH_QUIZ))
    const { unmount } = renderLesson('co-so-du-lieu-la-gi')
    expect(await screen.findByText(/^Khoảng 1 phút đọc/)).not.toBeNull()
    unmount()

    fetchLessonMock.mockResolvedValue(withQuickCheck(WITHOUT_QUIZ))
    renderLesson('viet-ham-trong-python')
    expect(await screen.findByText(/^Khoảng 5 phút đọc/)).not.toBeNull()
  })
})

describe('LessonPage — tự kiểm tra', () => {
  it('bài có dữ liệu: câu hỏi nằm sau nội dung bài và trước nút "Hoàn thành bài"', async () => {
    fetchLessonMock.mockResolvedValue(WITH_QUIZ)

    renderLesson('co-so-du-lieu-la-gi')

    const quizHeading = await screen.findByRole('heading', { name: 'Tự kiểm tra' })
    expect(screen.getAllByRole('group')).toHaveLength(3)
    const body = screen.getByText('Nội dung hai.')
    const finish = screen.getByRole('button', { name: 'Hoàn thành bài' })
    expect(body.compareDocumentPosition(quizHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(quizHeading.compareDocumentPosition(finish) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('chưa trả lời hết: "Hoàn thành bài" khóa và nêu lý do; trả lời hết (kể cả sai) thì bật và gửi COMPLETED', async () => {
    fetchLessonMock.mockResolvedValue(WITH_QUIZ)
    renderLesson('co-so-du-lieu-la-gi')

    await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    const finish = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    expect(finish.disabled).toBe(true)

    // Trả lời cả ba câu, cố ý chọn sai câu đầu: vẫn được hoàn thành.
    const groups = screen.getAllByRole('group')
    const activity = getLessonActivity('co-so-du-lieu-la-gi')!
    const wrongFirst = activity.questions[0].options.findIndex((_, i) => i !== activity.questions[0].answer)
    fireEvent.click(within(groups[0]).getByRole('radio', { name: activity.questions[0].options[wrongFirst] }))
    fireEvent.click(within(groups[0]).getByRole('button', { name: 'Kiểm tra' }))
    expect(finish.disabled).toBe(true)
    expect(screen.getByText(/đã trả lời 1\/3/)).not.toBeNull()
    for (const i of [1, 2]) {
      const q = activity.questions[i]
      fireEvent.click(within(groups[i]).getByRole('radio', { name: q.options[q.answer] }))
      fireEvent.click(within(groups[i]).getByRole('button', { name: 'Kiểm tra' }))
    }

    await waitFor(() => expect(finish.disabled).toBe(false))
    expect(screen.queryByText(/Trả lời đủ/)).toBeNull()
    expect(screen.getByText('Đúng 2/3')).not.toBeNull()
    fireEvent.click(finish)
    await waitFor(() => expect(recordProgressMock).toHaveBeenLastCalledWith(3, 'COMPLETED'))
  })

  it('"Làm lại" khóa lại nút "Hoàn thành bài" khi bài chưa hoàn thành', async () => {
    fetchLessonMock.mockResolvedValue(WITH_QUIZ)
    renderLesson('co-so-du-lieu-la-gi')
    await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    const finish = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    answerAll()
    await waitFor(() => expect(finish.disabled).toBe(false))

    fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }))

    await waitFor(() => expect(finish.disabled).toBe(true))
    expect(screen.getByText(/đã trả lời 0\/3/)).not.toBeNull()
  })

  it('bài đã hoàn thành từ trước: vẫn cho luyện tập nhưng không đòi trả lời để hoàn thành', async () => {
    fetchLessonMock.mockResolvedValue(WITH_QUIZ)
    recordProgressMock.mockImplementation((lessonId) => Promise.resolve({ lessonId, status: 'COMPLETED' }))

    renderLesson('co-so-du-lieu-la-gi')

    expect((await screen.findByText('Bạn đã hoàn thành bài này.')).textContent).toContain('hoàn thành')
    expect(screen.getByRole('heading', { name: 'Tự kiểm tra' })).not.toBeNull()
    expect(screen.queryByText(/Trả lời đủ/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Hoàn thành bài' })).toBeNull()
  })

  it('bài chưa có dữ liệu: không có mục "Tự kiểm tra", nút "Hoàn thành bài" bật như cũ', async () => {
    fetchLessonMock.mockResolvedValue(WITHOUT_QUIZ)

    renderLesson('viet-ham-trong-python')

    const finish = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    await waitFor(() => expect(finish.disabled).toBe(false))
    expect(screen.queryByRole('heading', { name: 'Tự kiểm tra' })).toBeNull()
    expect(screen.queryByRole('group')).toBeNull()
    expect(screen.queryByText(/Trả lời đủ/)).toBeNull()
  })

  it('"Xem lại mục này" cuộn tới đúng tiêu đề trong bài (id muc-... không đổi)', async () => {
    fetchLessonMock.mockResolvedValue(WITH_QUIZ)
    renderLesson('co-so-du-lieu-la-gi')
    await screen.findByRole('heading', { name: 'Tự kiểm tra' })
    const target = document.getElementById('muc-bang-truong-ban-ghi')
    expect(target).not.toBeNull()
    scrollIntoViewMock.mockClear()

    const groups = screen.getAllByRole('group')
    const q = getLessonActivity('co-so-du-lieu-la-gi')!.questions[0]
    fireEvent.click(within(groups[0]).getByRole('radio', { name: q.options[q.answer] }))
    fireEvent.click(within(groups[0]).getByRole('button', { name: 'Kiểm tra' }))
    fireEvent.click(within(groups[0]).getByRole('link', { name: 'Xem lại mục này' }))

    await waitFor(() => expect(scrollIntoViewMock).toHaveBeenCalled())
    expect((scrollIntoViewMock.mock.contexts.at(-1) as HTMLElement).id).toBe('muc-bang-truong-ban-ghi')
  })
})
