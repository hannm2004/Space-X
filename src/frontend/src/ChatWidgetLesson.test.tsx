import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askAssistant, type ChatAnswer } from './agentApi'
import { askAboutLesson, setLessonContext, type LessonAssistantContext } from './assistantContext'
import ChatWidget from './ChatWidget'
import { AuthContext, type AuthState } from './useAuth'

vi.mock('./agentApi', async (original) => ({ ...(await original<typeof import('./agentApi')>()), askAssistant: vi.fn() }))

const askMock = vi.mocked(askAssistant)

const AN: AuthState = {
  status: 'authenticated',
  user: { displayName: 'An', email: 'an@example.com', role: 'LEARNER' },
}

const TRA_LOI: ChatAnswer = { answer: 'Đây là câu trả lời.', grounded: true, citations: [], cards: [], toolCalls: [] }

const BAI: LessonAssistantContext = {
  slug: 'co-so-du-lieu-la-gi',
  title: 'Cơ sở dữ liệu là gì',
  suggestions: ['Gợi ý bài một', 'Gợi ý bài hai', 'Gợi ý bài ba'],
}

function renderChat() {
  return render(
    <MemoryRouter initialEntries={['/bai/co-so-du-lieu-la-gi']}>
      <AuthContext.Provider value={{ state: AN, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <ChatWidget />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

function mo() {
  fireEvent.click(screen.getByRole('button', { name: 'Hỏi trợ lý' }))
  return within(screen.getByRole('dialog', { name: 'Trợ lý SPACE-X' }))
}

function hoi(khung: ReturnType<typeof mo>, cau: string) {
  fireEvent.change(khung.getByLabelText('Câu hỏi của bạn'), { target: { value: cau } })
  fireEvent.click(khung.getByRole('button', { name: 'Gửi' }))
}

beforeEach(() => {
  sessionStorage.clear()
  askMock.mockReset()
  askMock.mockResolvedValue(TRA_LOI)
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  act(() => setLessonContext(null))
  cleanup()
})

describe('ChatWidget — ngữ cảnh bài học', () => {
  it('ngoài trang bài: không có dòng ngữ cảnh, gợi ý như cũ', () => {
    renderChat()
    const khung = mo()

    expect(khung.queryByText(/Đang hỏi về bài/)).toBeNull()
    expect(khung.getByRole('button', { name: 'Khóa nào cho người mới bắt đầu?' })).not.toBeNull()
  })

  it('ở trang bài: ghi rõ đang hỏi về bài nào và đổi sang 3 gợi ý theo bài', () => {
    renderChat()
    act(() => setLessonContext(BAI))
    const khung = mo()

    expect(khung.getByText(/Đang hỏi về bài:/).closest('p')!.textContent).toContain('Cơ sở dữ liệu là gì')
    const goiY = within(khung.getByRole('list', { name: 'Câu hỏi gợi ý' })).getAllByRole('button')
    expect(goiY.map((b) => b.textContent)).toEqual(['Gợi ý bài một', 'Gợi ý bài hai', 'Gợi ý bài ba'])
    expect(khung.queryByRole('button', { name: 'Khóa nào cho người mới bắt đầu?' })).toBeNull()
  })

  it('gửi kèm tên bài nhưng màn hình chỉ hiện câu người dùng gõ', async () => {
    renderChat()
    act(() => setLessonContext(BAI))
    const khung = mo()

    hoi(khung, 'Đoạn này nói về gì?')

    await waitFor(() => expect(askMock).toHaveBeenCalledTimes(1))
    const [message, history] = askMock.mock.calls[0]
    expect(message).toContain('Cơ sở dữ liệu là gì')
    expect(message).toContain('Đoạn này nói về gì?')
    expect(message.length).toBeLessThanOrEqual(500)
    expect(history).toEqual([])
    const log = khung.getByRole('log', { name: 'Hội thoại' })
    expect(within(log).getByText('Đoạn này nói về gì?')).not.toBeNull()
    expect(log.textContent).not.toContain('Cơ sở dữ liệu là gì')
    expect(await within(log).findByText('Đây là câu trả lời.')).not.toBeNull()
  })

  it('lịch sử gửi lên chỉ gồm chữ người dùng gõ, không lặp tên bài ở từng lượt', async () => {
    renderChat()
    act(() => setLessonContext(BAI))
    const khung = mo()
    hoi(khung, 'Câu một?')
    await within(khung.getByRole('log')).findByText('Đây là câu trả lời.')

    hoi(khung, 'Câu hai?')

    await waitFor(() => expect(askMock).toHaveBeenCalledTimes(2))
    expect(askMock.mock.calls[1][1]).toEqual([
      { role: 'user', content: 'Câu một?' },
      { role: 'assistant', content: 'Đây là câu trả lời.' },
    ])
  })

  it('tắt ngữ cảnh: không còn dòng ghi chú, không kèm tên bài, gợi ý trở lại như cũ; bật lại được', async () => {
    renderChat()
    act(() => setLessonContext(BAI))
    const khung = mo()

    fireEvent.click(khung.getByRole('button', { name: 'Tắt ngữ cảnh bài' }))

    expect(khung.queryByText(/Đang hỏi về bài:/)).toBeNull()
    expect(khung.getByRole('button', { name: 'Khóa nào cho người mới bắt đầu?' })).not.toBeNull()
    hoi(khung, 'Đoạn này nói về gì?')
    await waitFor(() => expect(askMock).toHaveBeenCalledTimes(1))
    expect(askMock.mock.calls[0][0]).toBe('Đoạn này nói về gì?')

    fireEvent.click(khung.getByRole('button', { name: 'Bật lại ngữ cảnh bài' }))
    expect(khung.getByText(/Đang hỏi về bài:/)).not.toBeNull()
  })

  it('tổng độ dài gửi đi không quá 500 ký tự: giới hạn ô nhập giảm theo tên bài, tên quá dài bị cắt', async () => {
    renderChat()
    act(() => setLessonContext({ ...BAI, title: 'Rất dài '.repeat(60) }))
    const khung = mo()
    const o = khung.getByLabelText('Câu hỏi của bạn') as HTMLInputElement

    expect(o.maxLength).toBeLessThan(500)
    expect(o.maxLength).toBeGreaterThan(300)
    hoi(khung, 'x'.repeat(o.maxLength))

    await waitFor(() => expect(askMock).toHaveBeenCalledTimes(1))
    expect(askMock.mock.calls[0][0].length).toBeLessThanOrEqual(500)
  })

  it('khi tắt ngữ cảnh ô nhập lại cho đủ 500 ký tự', () => {
    renderChat()
    act(() => setLessonContext(BAI))
    const khung = mo()
    const o = khung.getByLabelText('Câu hỏi của bạn') as HTMLInputElement
    expect(o.maxLength).toBeLessThan(500)

    fireEvent.click(khung.getByRole('button', { name: 'Tắt ngữ cảnh bài' }))

    expect(o.maxLength).toBe(500)
  })

  it('rời trang bài thì dòng ngữ cảnh mất, và trạng thái tắt không dính sang bài sau', () => {
    renderChat()
    act(() => setLessonContext(BAI))
    const khung = mo()
    fireEvent.click(khung.getByRole('button', { name: 'Tắt ngữ cảnh bài' }))

    act(() => setLessonContext(null))
    expect(khung.queryByText(/Đang hỏi về bài/)).toBeNull()
    expect(khung.queryByRole('button', { name: 'Bật lại ngữ cảnh bài' })).toBeNull()

    act(() => setLessonContext({ ...BAI, slug: 'bai-khac', title: 'Bài khác' }))
    expect(khung.getByText(/Đang hỏi về bài:/).closest('p')!.textContent).toContain('Bài khác')
  })

  it('"Hỏi trợ lý" từ câu làm sai: mở khung và điền sẵn câu hỏi nhưng KHÔNG tự gửi', async () => {
    renderChat()
    act(() => setLessonContext(BAI))

    act(() => askAboutLesson('Giải thích giúp mình câu này.'))

    const khung = within(await screen.findByRole('dialog', { name: 'Trợ lý SPACE-X' }))
    expect((khung.getByLabelText('Câu hỏi của bạn') as HTMLInputElement).value).toBe('Giải thích giúp mình câu này.')
    expect(askMock).not.toHaveBeenCalled()
  })

  it('đã điền sẵn thì người dùng sửa được rồi mới bấm Gửi', async () => {
    renderChat()
    act(() => setLessonContext(BAI))
    act(() => askAboutLesson('Giải thích giúp mình câu này.'))
    const khung = within(await screen.findByRole('dialog', { name: 'Trợ lý SPACE-X' }))

    fireEvent.click(khung.getByRole('button', { name: 'Gửi' }))

    await waitFor(() => expect(askMock).toHaveBeenCalledTimes(1))
    expect(askMock.mock.calls[0][0]).toContain('Giải thích giúp mình câu này.')
  })

  it('không còn chấm xanh "online" ở đầu khung chat', () => {
    renderChat()
    const khung = mo()

    expect(khung.getByText('Trả lời kèm nguồn trích dẫn')).not.toBeNull()
    expect(screen.getByRole('dialog', { name: 'Trợ lý SPACE-X' }).querySelector('[class*="53d58a"]')).toBeNull()
  })
})
