import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setLessonContext, useAssistantDraft, useLessonContext } from '../assistantContext'
import { fetchLesson, fetchLessons, fetchProgress, recordProgress } from '../learningApi'
import { getLessonActivity } from '../lessonActivities'
import LessonPage from './LessonPage'

vi.mock('../learningApi', () => ({
  fetchLesson: vi.fn(),
  fetchLessons: vi.fn(),
  fetchProgress: vi.fn(),
  recordProgress: vi.fn(),
}))

const fetchLessonMock = vi.mocked(fetchLesson)
const fetchLessonsMock = vi.mocked(fetchLessons)
const fetchProgressMock = vi.mocked(fetchProgress)
const recordProgressMock = vi.mocked(recordProgress)

const CITE = '> Bài viết bám theo khung Chương trình giáo dục phổ thông 2018.'
const NOI_DUNG = [
  '# Cơ sở dữ liệu là gì',
  '',
  '## Vấn đề của dữ liệu rời rạc',
  '',
  'Nội dung một.',
  '',
  '## Bảng, trường, bản ghi',
  '',
  'Nội dung hai.',
  '',
  '## Kiểm tra nhanh',
  '',
  '1. Câu hỏi cũ?',
  '',
  CITE,
].join('\n')

const BAI_3 = {
  id: 3,
  slug: 'co-so-du-lieu-la-gi',
  title: 'Cơ sở dữ liệu là gì',
  summary: null,
  contentMd: NOI_DUNG,
  course: { slug: 'tin-hoc-11', title: 'Tin học 11' },
  previous: { slug: 'tep-va-thu-muc', title: 'Tệp và thư mục' },
  next: { slug: 'thuat-toan-tim-kiem', title: 'Thuật toán tìm kiếm' },
}
const BAI_KHONG_QUIZ = {
  ...BAI_3,
  id: 9,
  slug: 'viet-ham-trong-python',
  title: 'Viết hàm',
  contentMd: '# Viết hàm\n\n## Cú pháp\n\nNội dung.\n\n## Kiểm tra nhanh\n\n1. Câu?\n',
  next: null,
}

const DANH_SACH = ['he-dieu-hanh-lam-gi', 'tep-va-thu-muc', 'co-so-du-lieu-la-gi', 'thuat-toan-tim-kiem', 'trang-web'].map(
  (slug, i) => ({ id: i + 1, slug, title: `Bài số ${i + 1}`, summary: null }),
)

function Probe() {
  const lesson = useLessonContext()
  const draft = useAssistantDraft()
  return (
    <p data-testid="probe">
      {JSON.stringify({ lesson: lesson && { slug: lesson.slug, title: lesson.title, n: lesson.suggestions.length }, draft: draft?.text ?? null })}
    </p>
  )
}

function renderLesson(slug: string) {
  return render(
    <MemoryRouter initialEntries={[`/bai/${slug}`]}>
      <Probe />
      <Routes>
        <Route path="/bai/:lessonSlug" element={<LessonPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const probe = () => JSON.parse(screen.getByTestId('probe').textContent!) as { lesson: { slug: string; title: string; n: number } | null; draft: string | null }

beforeEach(() => {
  fetchLessonMock.mockReset()
  fetchLessonsMock.mockReset()
  fetchProgressMock.mockReset()
  recordProgressMock.mockReset()
  fetchLessonsMock.mockResolvedValue(DANH_SACH)
  fetchProgressMock.mockResolvedValue([])
  recordProgressMock.mockImplementation((lessonId) => Promise.resolve({ lessonId, status: 'IN_PROGRESS' }))
  Element.prototype.scrollIntoView = vi.fn() as unknown as typeof Element.prototype.scrollIntoView
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  act(() => setLessonContext(null))
})

function answerAll(correctFirst: boolean) {
  const activity = getLessonActivity('co-so-du-lieu-la-gi')!
  const groups = screen.getAllByRole('group')
  activity.questions.forEach((q, i) => {
    const wrong = q.options.findIndex((_, c) => c !== q.answer)
    const pick = i === 0 && !correctFirst ? wrong : q.answer
    fireEvent.click(within(groups[i]).getByRole('radio', { name: q.options[pick] }))
    fireEvent.click(within(groups[i]).getByRole('button', { name: 'Kiểm tra' }))
  })
}

describe('LessonPage — đầu bài', () => {
  it('ghi vị trí "Bài 3/5", thời gian đọc và số câu hỏi', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)

    renderLesson('co-so-du-lieu-la-gi')

    const meta = await screen.findByTestId('lesson-meta')
    await waitFor(() => expect(meta.textContent).toContain('Bài 3/5'))
    expect(meta.textContent).toMatch(/Khoảng \d+ phút đọc/)
    expect(meta.textContent).toContain('3 câu hỏi')
  })

  it('có khung "Sau bài này bạn sẽ" với các mục tiêu của bài', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)

    renderLesson('co-so-du-lieu-la-gi')

    const box = await screen.findByRole('region', { name: 'Sau bài này bạn sẽ' })
    const items = within(box).getAllByRole('listitem').map((li) => li.textContent)
    expect(items).toEqual(getLessonActivity('co-so-du-lieu-la-gi')!.objectives)
  })

  it('bài chưa có dữ liệu: không có số câu hỏi, không có khung mục tiêu, vẫn có phút đọc', async () => {
    fetchLessonMock.mockResolvedValue(BAI_KHONG_QUIZ)

    renderLesson('viet-ham-trong-python')

    const meta = await screen.findByTestId('lesson-meta')
    expect(meta.textContent).toMatch(/Khoảng \d+ phút đọc/)
    expect(meta.textContent).not.toContain('câu hỏi')
    expect(screen.queryByRole('region', { name: 'Sau bài này bạn sẽ' })).toBeNull()
  })

  it('không tải được danh sách bài của khóa thì bỏ "Bài x/y", phần còn lại vẫn hiện', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)
    fetchLessonsMock.mockRejectedValue(new Error('mạng'))

    renderLesson('co-so-du-lieu-la-gi')

    const meta = await screen.findByTestId('lesson-meta')
    await waitFor(() => expect(fetchLessonsMock).toHaveBeenCalled())
    expect(meta.textContent).not.toMatch(/Bài \d+\/\d+/)
    expect(meta.textContent).toMatch(/Khoảng \d+ phút đọc/)
  })
})

describe('LessonPage — danh sách mục trong mục lục', () => {
  it('bài có trắc nghiệm: các mục của bài + "Kiểm tra ngắn" trỏ tới khung trắc nghiệm, không còn "Kiểm tra nhanh"', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)

    renderLesson('co-so-du-lieu-la-gi')

    const list = await screen.findByRole('list', { name: 'Trong bài này' })
    const links = within(list).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Vấn đề của dữ liệu rời rạc', 'Bảng, trường, bản ghi', 'Kiểm tra ngắn'])
    expect(links[2].getAttribute('href')).toContain('#muc-kiem-tra-nhanh')
    expect(within(list).queryByText('Kiểm tra nhanh')).toBeNull()
  })

  it('bài chưa có trắc nghiệm: giữ mục "Kiểm tra nhanh" của Markdown, không có "Kiểm tra ngắn"', async () => {
    fetchLessonMock.mockResolvedValue(BAI_KHONG_QUIZ)
    fetchLessonsMock.mockResolvedValue([...DANH_SACH, { id: 9, slug: 'viet-ham-trong-python', title: 'Viết hàm', summary: null }])

    renderLesson('viet-ham-trong-python')

    const list = await screen.findByRole('list', { name: 'Trong bài này' })
    expect(within(list).getAllByRole('link').map((l) => l.textContent)).toEqual(['Cú pháp', 'Kiểm tra nhanh'])
  })
})

describe('LessonPage — cuối bài', () => {
  it('có "Cần nhớ" với 3 điều, nằm sau khung tự kiểm tra và trước nút hoàn thành', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)

    renderLesson('co-so-du-lieu-la-gi')

    const box = await screen.findByRole('region', { name: 'Cần nhớ' })
    expect(within(box).getAllByRole('listitem').map((li) => li.textContent)).toEqual(getLessonActivity('co-so-du-lieu-la-gi')!.takeaways)
    const quiz = screen.getByRole('heading', { name: 'Tự kiểm tra' })
    const finish = screen.getByRole('button', { name: 'Hoàn thành bài' })
    expect(quiz.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(box.compareDocumentPosition(finish) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('bài chưa có dữ liệu: không có "Cần nhớ"', async () => {
    fetchLessonMock.mockResolvedValue(BAI_KHONG_QUIZ)

    renderLesson('viet-ham-trong-python')

    await screen.findByRole('button', { name: 'Hoàn thành bài' })
    expect(screen.queryByRole('region', { name: 'Cần nhớ' })).toBeNull()
  })

  it('chưa hoàn thành thì chưa có nút "Học tiếp"; hoàn thành xong hiện kết quả và nút chính "Học tiếp: <tên bài>"', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)
    renderLesson('co-so-du-lieu-la-gi')
    await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    expect(screen.queryByRole('link', { name: /Học tiếp/ })).toBeNull()

    answerAll(false)
    const finish = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    await waitFor(() => expect(finish.disabled).toBe(false))
    expect(screen.queryByRole('link', { name: /Học tiếp/ })).toBeNull()
    fireEvent.click(finish)

    const next = await screen.findByRole('link', { name: 'Học tiếp: Thuật toán tìm kiếm' })
    expect(next.getAttribute('href')).toBe('/bai/thuat-toan-tim-kiem')
    expect(next.className).toContain('btn-primary')
    expect(screen.getByText('Kết quả tự kiểm tra: đúng 2/3')).not.toBeNull()
    expect(screen.getByText('Bạn đã hoàn thành bài này.')).not.toBeNull()
  })

  it('hoàn thành xong thì số "x/y bài hoàn thành" ở mục lục được tải lại', async () => {
    fetchLessonMock.mockResolvedValue({ ...BAI_KHONG_QUIZ, next: null })
    fetchLessonsMock.mockResolvedValue([...DANH_SACH, { id: 9, slug: 'viet-ham-trong-python', title: 'Viết hàm', summary: null }])
    const tienDo = (done: number) => [
      { courseId: 1, courseSlug: 'tin-hoc-11', courseTitle: 'Tin học 11', completedLessons: done, totalLessons: 6, percent: 0, continueLesson: null },
    ]
    fetchProgressMock.mockResolvedValueOnce(tienDo(1)).mockResolvedValue(tienDo(2))
    renderLesson('viet-ham-trong-python')
    expect(await screen.findByText('1/6 bài hoàn thành')).not.toBeNull()
    const finish = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    await waitFor(() => expect(finish.disabled).toBe(false))

    fireEvent.click(finish)

    expect(await screen.findByText('2/6 bài hoàn thành')).not.toBeNull()
  })

  it('bài cuối khóa: nút chính dẫn về trang khóa', async () => {
    fetchLessonMock.mockResolvedValue({ ...BAI_3, next: null })
    renderLesson('co-so-du-lieu-la-gi')
    await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    answerAll(true)
    const finish = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    await waitFor(() => expect(finish.disabled).toBe(false))
    fireEvent.click(finish)

    const back = await screen.findByRole('link', { name: 'Về trang khóa Tin học 11' })
    expect(back.getAttribute('href')).toBe('/khoa-hoc/tin-hoc-11')
    expect(back.className).toContain('btn-primary')
    expect(screen.getByText('Kết quả tự kiểm tra: đúng 3/3')).not.toBeNull()
  })

  it('mở lại bài đã hoàn thành: có "Học tiếp" ngay, không bịa kết quả khi chưa làm lại', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)
    recordProgressMock.mockImplementation((lessonId) => Promise.resolve({ lessonId, status: 'COMPLETED' }))

    renderLesson('co-so-du-lieu-la-gi')

    expect(await screen.findByRole('link', { name: 'Học tiếp: Thuật toán tìm kiếm' })).not.toBeNull()
    expect(screen.queryByText(/Kết quả tự kiểm tra/)).toBeNull()
  })

  it('bài không có trắc nghiệm vẫn có "Học tiếp" sau khi hoàn thành, không có dòng kết quả', async () => {
    fetchLessonMock.mockResolvedValue({ ...BAI_KHONG_QUIZ, next: { slug: 'bai-ke', title: 'Bài kế' } })
    renderLesson('viet-ham-trong-python')

    const finish = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    await waitFor(() => expect(finish.disabled).toBe(false))
    fireEvent.click(finish)
    await waitFor(() => expect(recordProgressMock).toHaveBeenLastCalledWith(9, 'COMPLETED'))

    expect(await screen.findByRole('link', { name: 'Học tiếp: Bài kế' })).not.toBeNull()
    expect(screen.queryByText(/Kết quả tự kiểm tra/)).toBeNull()
  })
})

describe('LessonPage — trợ lý AI', () => {
  it('khai báo bài đang đọc cùng 3 gợi ý theo bài, và xóa khi rời trang bài', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)

    const { unmount } = renderLesson('co-so-du-lieu-la-gi')
    await screen.findByRole('heading', { name: 'Cơ sở dữ liệu là gì', level: 1 })

    await waitFor(() => expect(probe().lesson).toEqual({ slug: 'co-so-du-lieu-la-gi', title: 'Cơ sở dữ liệu là gì', n: 3 }))
    unmount()

    // Probe đã bị gỡ cùng cây; kiểm bằng cách dựng lại Probe riêng.
    render(<Probe />)
    expect(probe().lesson).toBeNull()
  })

  it('bài chưa có dữ liệu vẫn có ngữ cảnh (tên bài) và 3 gợi ý chung theo bài', async () => {
    fetchLessonMock.mockResolvedValue(BAI_KHONG_QUIZ)

    renderLesson('viet-ham-trong-python')

    await waitFor(() => expect(probe().lesson).toEqual({ slug: 'viet-ham-trong-python', title: 'Viết hàm', n: 3 }))
  })

  it('nút "Hỏi trợ lý về câu này" ở câu sai chỉ điền sẵn câu hỏi, không gửi', async () => {
    fetchLessonMock.mockResolvedValue(BAI_3)
    renderLesson('co-so-du-lieu-la-gi')
    await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    const group = screen.getAllByRole('group')[0]
    const q = getLessonActivity('co-so-du-lieu-la-gi')!.questions[0]
    const wrong = q.options.findIndex((_, c) => c !== q.answer)
    fireEvent.click(within(group).getByRole('radio', { name: q.options[wrong] }))
    fireEvent.click(within(group).getByRole('button', { name: 'Kiểm tra' }))

    fireEvent.click(within(group).getByRole('button', { name: 'Hỏi trợ lý về câu này' }))

    expect(probe().draft).toContain('Bảng học sinh có các cột')
  })
})
