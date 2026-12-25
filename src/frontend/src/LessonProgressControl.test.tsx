import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './client'
import { recordProgress, type LessonProgress } from './learningApi'
import LessonProgressControl from './LessonProgressControl'

vi.mock('./learningApi', () => ({ recordProgress: vi.fn() }))

const recordMock = vi.mocked(recordProgress)

const LESSON_ID = 11

function ghi(status: LessonProgress['status']): LessonProgress {
  return { lessonId: LESSON_ID, status }
}

beforeEach(() => {
  recordMock.mockReset()
})

describe('LessonProgressControl — mở bài', () => {
  it('vừa mở bài thì ghi IN_PROGRESS đúng một lần cho đúng bài', async () => {
    recordMock.mockResolvedValue(ghi('IN_PROGRESS'))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    await screen.findByRole('button', { name: 'Hoàn thành bài' })
    expect(recordMock).toHaveBeenCalledTimes(1)
    expect(recordMock).toHaveBeenCalledWith(LESSON_ID, 'IN_PROGRESS')
  })

  it('trong lúc chờ máy chủ, nút bị vô hiệu vì chưa biết bài đã hoàn thành hay chưa', () => {
    recordMock.mockReturnValue(new Promise(() => {}))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    const button = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })

  it('bài chưa hoàn thành: nút "Hoàn thành bài" bấm được', async () => {
    recordMock.mockResolvedValue(ghi('IN_PROGRESS'))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    const button = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    expect(screen.queryByText('Bạn đã hoàn thành bài này.')).toBeNull()
  })

  // Máy chủ không hạ bài đã COMPLETED: gửi IN_PROGRESS vẫn nhận lại COMPLETED, giao diện phải theo kết quả đó.
  it('mở lại bài đã hoàn thành: báo đã hoàn thành và không còn nút', async () => {
    recordMock.mockResolvedValue(ghi('COMPLETED'))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    expect(await screen.findByText('Bạn đã hoàn thành bài này.')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Hoàn thành bài' })).toBeNull()
  })
})

describe('LessonProgressControl — bấm "Hoàn thành bài"', () => {
  it('gửi COMPLETED, trong lúc lưu nút bị vô hiệu (bấm đúp chỉ gửi một lần), xong thì báo đã hoàn thành', async () => {
    let xong: (value: LessonProgress) => void = () => {}
    recordMock.mockResolvedValueOnce(ghi('IN_PROGRESS'))
    recordMock.mockReturnValueOnce(
      new Promise<LessonProgress>((resolve) => {
        xong = resolve
      }),
    )
    render(<LessonProgressControl lessonId={LESSON_ID} />)
    const button = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement

    fireEvent.click(button)
    fireEvent.click(button)

    expect(button.disabled).toBe(true)
    expect(recordMock).toHaveBeenCalledTimes(2)
    expect(recordMock).toHaveBeenLastCalledWith(LESSON_ID, 'COMPLETED')

    xong(ghi('COMPLETED'))

    expect(await screen.findByText('Bạn đã hoàn thành bài này.')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Hoàn thành bài' })).toBeNull()
  })

  it('lưu lỗi thì báo bằng câu cố định (không in nội dung lỗi của máy chủ), nút bấm lại được và thử lại thành công', async () => {
    recordMock.mockResolvedValueOnce(ghi('IN_PROGRESS'))
    recordMock.mockRejectedValueOnce(new Error('SQLException: bí mật nội bộ'))
    recordMock.mockResolvedValueOnce(ghi('COMPLETED'))
    render(<LessonProgressControl lessonId={LESSON_ID} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Hoàn thành bài' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Không ghi nhận được, hãy thử lại.')
    expect(alert.textContent).not.toContain('SQLException')
    const button = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    expect(button.disabled).toBe(false)

    fireEvent.click(button)

    expect(await screen.findByText('Bạn đã hoàn thành bài này.')).not.toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('LessonProgressControl — lỗi khi mở bài', () => {
  it('lỗi chung: báo câu cố định kèm nút "Thử lại"; thử lại thành công thì hiện nút hoàn thành', async () => {
    recordMock.mockRejectedValueOnce(new Error('SQLException: bí mật nội bộ'))
    recordMock.mockResolvedValueOnce(ghi('IN_PROGRESS'))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Không lưu được tiến độ.')
    expect(alert.textContent).not.toContain('SQLException')
    expect(screen.queryByRole('button', { name: 'Hoàn thành bài' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('button', { name: 'Hoàn thành bài' })).not.toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(recordMock).toHaveBeenCalledTimes(2)
  })

  it('401 (hết phiên đăng nhập): mời đăng nhập để lưu tiến độ', async () => {
    recordMock.mockRejectedValue(new ApiError(401, 'Bạn cần đăng nhập'))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Bạn cần đăng nhập để lưu tiến độ.')
  })
})

describe('LessonProgressControl — bài có câu hỏi tự kiểm tra (gate)', () => {
  it('chưa trả lời hết: nút chưa bật và ghi rõ lý do (kèm số câu đã trả lời), lý do gắn vào nút bằng aria-describedby', async () => {
    recordMock.mockResolvedValue(ghi('IN_PROGRESS'))

    render(<LessonProgressControl lessonId={LESSON_ID} gate={{ answered: 1, total: 3 }} />)

    // Dòng lý do chỉ hiện sau khi đã tải xong trạng thái bài, nên khi nó có mặt thì nút đang khóa là vì chưa đủ câu trả lời.
    const reason = await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    const button = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    expect(reason.textContent).toContain('đã trả lời 1/3')
    expect(reason.textContent).toContain('không cần đúng hết')
    expect(button.getAttribute('aria-describedby')).toBe(reason.id)
    expect(reason.id).not.toBe('')
  })

  it('trả lời đủ (đúng hay sai đều được): nút bật, lý do biến mất, bấm thì gửi COMPLETED', async () => {
    recordMock.mockResolvedValue(ghi('IN_PROGRESS'))

    render(<LessonProgressControl lessonId={LESSON_ID} gate={{ answered: 3, total: 3 }} />)

    const button = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    await vi.waitFor(() => expect(button.disabled).toBe(false))
    expect(screen.queryByText(/Trả lời đủ/)).toBeNull()
    fireEvent.click(button)
    await vi.waitFor(() => expect(recordMock).toHaveBeenLastCalledWith(LESSON_ID, 'COMPLETED'))
  })

  it('đổi từ chưa đủ sang đủ câu thì nút bật theo, không cần tải lại', async () => {
    recordMock.mockResolvedValue(ghi('IN_PROGRESS'))

    const { rerender } = render(<LessonProgressControl lessonId={LESSON_ID} gate={{ answered: 2, total: 3 }} />)
    await screen.findByText(/Trả lời đủ 3 câu hỏi/)
    const button = screen.getByRole('button', { name: 'Hoàn thành bài' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)

    rerender(<LessonProgressControl lessonId={LESSON_ID} gate={{ answered: 3, total: 3 }} />)

    await vi.waitFor(() => expect(button.disabled).toBe(false))
  })

  it('bài đã hoàn thành từ trước: giữ nguyên, báo đã hoàn thành và không đòi trả lời câu hỏi', async () => {
    recordMock.mockResolvedValue(ghi('COMPLETED'))

    render(<LessonProgressControl lessonId={LESSON_ID} gate={{ answered: 0, total: 3 }} />)

    expect((await screen.findByRole('status')).textContent).toContain('Bạn đã hoàn thành bài này.')
    expect(screen.queryByRole('button', { name: 'Hoàn thành bài' })).toBeNull()
    expect(screen.queryByText(/Trả lời đủ/)).toBeNull()
  })

  it('không có gate (bài chưa có câu hỏi): hoạt động như cũ, không có dòng lý do', async () => {
    recordMock.mockResolvedValue(ghi('IN_PROGRESS'))

    render(<LessonProgressControl lessonId={LESSON_ID} />)

    const button = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    await vi.waitFor(() => expect(button.disabled).toBe(false))
    expect(screen.queryByText(/Trả lời đủ/)).toBeNull()
    expect(button.getAttribute('aria-describedby')).toBeNull()
  })

  it('lỗi lưu tiến độ vẫn hiện như cũ khi đã trả lời đủ câu hỏi', async () => {
    recordMock.mockResolvedValueOnce(ghi('IN_PROGRESS')).mockRejectedValueOnce(new ApiError(500, 'Lỗi'))

    render(<LessonProgressControl lessonId={LESSON_ID} gate={{ answered: 3, total: 3 }} />)
    const button = (await screen.findByRole('button', { name: 'Hoàn thành bài' })) as HTMLButtonElement
    await vi.waitFor(() => expect(button.disabled).toBe(false))
    fireEvent.click(button)

    expect((await screen.findByRole('alert')).textContent).toContain('Không ghi nhận được')
  })
})
