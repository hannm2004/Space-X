import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { askAssistant, type ChatAnswer } from './agentApi'
import ChatWidget from './ChatWidget'
import { ApiError } from './client'
import { AuthContext, type AuthState } from './useAuth'

// Chỉ thay hàm gọi mạng; phần kiểm dạng dữ liệu (dùng khi đọc lại hội thoại) giữ bản thật.
vi.mock('./agentApi', async (original) => ({ ...(await original<typeof import('./agentApi')>()), askAssistant: vi.fn() }))

const askMock = vi.mocked(askAssistant)

const KHACH: AuthState = { status: 'anonymous' }
const AN: AuthState = {
  status: 'authenticated',
  user: { displayName: 'An', email: 'an@example.com', role: 'LEARNER' },
}
const BINH: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Bình', email: 'binh@example.com', role: 'LEARNER' },
}

const CO_NGUON: ChatAnswer = {
  answer: 'Có khóa Excel [1].',
  grounded: true,
  citations: [{ n: 1, title: 'Khóa Excel', path: '/khoa-hoc/excel' }],
  cards: [{ slug: 'excel', title: 'Excel nâng cao', path: '/khoa-hoc/excel', accessType: 'PAID', tuitionVnd: 1500000 }],
  toolCalls: [{ name: 'searchCourses' }],
}

function ui(auth: AuthState, path: string) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <Link to="/trang-khac">đi trang khác</Link>
        <ChatWidget />
      </AuthContext.Provider>
    </MemoryRouter>
  )
}

function renderChat(auth: AuthState = KHACH, path = '/') {
  return render(ui(auth, path))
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
  askMock.mockResolvedValue(CO_NGUON)
})

describe('ChatWidget — mở, đóng, nơi hiển thị', () => {
  // L3: màn hẹp (dưới 640 px) khung chat phủ toàn màn hình; từ breakpoint sm trở lên mới là hộp nổi ở góc.
  it('khung chat phủ toàn màn hình ở màn hẹp và chỉ thành hộp nổi từ breakpoint sm', () => {
    renderChat()
    mo()

    const lop = screen.getByRole('dialog', { name: 'Trợ lý SPACE-X' }).className.split(/\s+/)
    expect(lop).toContain('inset-0')
    expect(lop).toContain('w-full')
    expect(lop).toContain('sm:inset-auto')
    expect(lop).toContain('sm:bottom-20')
    expect(lop).not.toContain('rounded-2xl')
  })

  it('mặc định đóng; mở thì focus vào ô nhập; Esc đóng và trả focus về nút', () => {
    renderChat()
    const nut = screen.getByRole('button', { name: 'Hỏi trợ lý' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(nut.getAttribute('aria-expanded')).toBe('false')

    const khung = mo()
    expect(document.activeElement).toBe(khung.getByLabelText('Câu hỏi của bạn'))

    fireEvent.keyDown(khung.getByLabelText('Câu hỏi của bạn'), { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(nut)
  })

  it('có câu gợi ý và lời nhắc AI có thể sai, không nhập thông tin cá nhân', () => {
    renderChat()
    const khung = mo()

    expect(khung.getByText(/có thể sai/)).not.toBeNull()
    expect(khung.getByText(/thông tin cá nhân/)).not.toBeNull()
    expect(khung.getByRole('button', { name: 'Có khóa miễn phí nào không?' })).not.toBeNull()
  })

  it('không hiện ở trang quản trị và trang thanh toán, có ở danh sách đơn', () => {
    for (const path of ['/quan-tri', '/quan-tri/don-hang', '/don-hang/SXABCDEFGH']) {
      renderChat(KHACH, path)
      expect(screen.queryByRole('button', { name: 'Hỏi trợ lý' })).toBeNull()
      cleanup()
    }
    renderChat(AN, '/don-hang')
    expect(screen.getByRole('button', { name: 'Hỏi trợ lý' })).not.toBeNull()
  })

  it('chưa biết ai đang đăng nhập thì chưa hiện', () => {
    renderChat({ status: 'loading' })

    expect(screen.queryByRole('button', { name: 'Hỏi trợ lý' })).toBeNull()
  })

  it('khách được nhắc rằng nội dung bài học cần đăng nhập', () => {
    renderChat(KHACH)
    expect(mo().getByText(/Đăng nhập để hỏi về nội dung bài học/)).not.toBeNull()
    cleanup()

    renderChat(AN)
    expect(mo().queryByText(/Đăng nhập để hỏi về nội dung bài học/)).toBeNull()
  })
})

describe('ChatWidget — hỏi và trả lời', () => {
  it('hiện câu hỏi, chỉ báo đang trả lời, rồi trả lời kèm trích dẫn và thẻ khóa', async () => {
    let xong: (answer: ChatAnswer) => void = () => {}
    askMock.mockReturnValue(new Promise((resolve) => (xong = resolve)))
    renderChat()
    const khung = mo()

    hoi(khung, '  Excel giá bao nhiêu?  ')

    const nhatKy = within(khung.getByRole('log'))
    expect(nhatKy.getByText('Excel giá bao nhiêu?')).not.toBeNull()
    expect(nhatKy.getByText('Đang trả lời...')).not.toBeNull()
    expect((khung.getByRole('button', { name: 'Gửi' }) as HTMLButtonElement).disabled).toBe(true)
    expect(askMock).toHaveBeenCalledWith('Excel giá bao nhiêu?', [])

    xong(CO_NGUON)

    expect(await nhatKy.findByText('Có khóa Excel [1].')).not.toBeNull()
    expect(nhatKy.getByRole('link', { name: '[1] Khóa Excel' }).getAttribute('href')).toBe('/khoa-hoc/excel')
    expect(nhatKy.getByRole('link', { name: /Excel nâng cao/ }).textContent).toContain('1.500.000 đ')
    expect(nhatKy.queryByText('Đang trả lời...')).toBeNull()
  })

  // Chữ của mô hình hiện như chữ thường: không dựng HTML hay liên kết từ nó.
  it('không biến chữ trong câu trả lời thành liên kết hay HTML', async () => {
    askMock.mockResolvedValue({
      ...CO_NGUON,
      citations: [],
      cards: [],
      grounded: false,
      answer: '<img src=x onerror=alert(1)> [bấm đây](https://xau.example)',
    })
    renderChat()
    const khung = mo()

    hoi(khung, 'x')

    const nhatKy = khung.getByRole('log')
    expect(await within(nhatKy).findByText(/bấm đây/)).not.toBeNull()
    expect(nhatKy.querySelector('img, a')).toBeNull()
  })

  it('câu gợi ý gửi đi ngay', async () => {
    renderChat()
    const khung = mo()

    fireEvent.click(khung.getByRole('button', { name: 'Có khóa miễn phí nào không?' }))

    expect(askMock).toHaveBeenCalledWith('Có khóa miễn phí nào không?', [])
    expect(await khung.findByText('Có khóa Excel [1].')).not.toBeNull()
  })

  it('câu sau gửi kèm lịch sử các lượt trước', async () => {
    renderChat()
    const khung = mo()
    hoi(khung, 'Câu một')
    await khung.findByText('Có khóa Excel [1].')

    hoi(khung, 'Câu hai')

    expect(askMock).toHaveBeenLastCalledWith('Câu hai', [
      { role: 'user', content: 'Câu một' },
      { role: 'assistant', content: 'Có khóa Excel [1].' },
    ])
  })

  it('câu trống không gửi', () => {
    renderChat()
    const khung = mo()

    hoi(khung, '   ')

    expect(askMock).not.toHaveBeenCalled()
  })

  it('lỗi máy chủ hoặc mất mạng hiện câu cố định, "Thử lại" gửi lại đúng câu', async () => {
    askMock.mockRejectedValueOnce(new ApiError(502, 'x', { detail: 'chi tiết máy chủ' }))
    renderChat()
    const khung = mo()
    hoi(khung, 'Câu một')

    const loi = await khung.findByRole('alert')
    expect(loi.textContent).toContain('Không kết nối được trợ lý')
    expect(loi.textContent).not.toContain('chi tiết máy chủ')

    fireEvent.click(khung.getByRole('button', { name: 'Thử lại' }))

    expect(await khung.findByText('Có khóa Excel [1].')).not.toBeNull()
    expect(askMock).toHaveBeenNthCalledWith(2, 'Câu một', [])
    expect(khung.queryByRole('alert')).toBeNull()
    expect(khung.getAllByText('Câu một')).toHaveLength(1)
  })

  it('hỏi quá nhiều thì hiện thời gian chờ máy chủ báo', async () => {
    askMock.mockRejectedValue(
      new ApiError(429, 'x', { detail: 'Bạn đã hỏi quá nhiều lần. Vui lòng thử lại sau 5 phút.' }),
    )
    renderChat()
    const khung = mo()

    hoi(khung, 'x')

    expect((await khung.findByRole('alert')).textContent).toContain('thử lại sau 5 phút')
  })
})

describe('ChatWidget — lịch sử chỉ ở trình duyệt', () => {
  it('"Xóa hội thoại" làm trống khung và bộ nhớ trình duyệt, hiện lại câu gợi ý', async () => {
    renderChat(AN)
    const khung = mo()
    expect(khung.queryByRole('button', { name: 'Xóa hội thoại' })).toBeNull()
    hoi(khung, 'Câu một')
    await khung.findByText('Có khóa Excel [1].')

    fireEvent.click(khung.getByRole('button', { name: 'Xóa hội thoại' }))

    expect(khung.queryByText('Câu một')).toBeNull()
    expect(sessionStorage.getItem('spacex-chat')).toBeNull()
    expect(khung.getByRole('button', { name: 'Có khóa miễn phí nào không?' })).not.toBeNull()
  })

  it('giữ hội thoại sau khi tải lại trang trong cùng thẻ', async () => {
    renderChat(AN)
    hoi(mo(), 'Câu một')
    await screen.findByText('Có khóa Excel [1].')
    cleanup()

    renderChat(AN)

    expect(mo().getByText('Câu một')).not.toBeNull()
  })

  // Máy dùng chung: người sau không đọc được hội thoại (có thể chứa nội dung bài trả phí) của người trước.
  it('đổi người dùng thì hội thoại cũ bị xóa', async () => {
    const { rerender } = renderChat(AN)
    hoi(mo(), 'Câu của An')
    await screen.findByText('Có khóa Excel [1].')

    rerender(ui(BINH, '/'))

    await waitFor(() => expect(screen.queryByText('Câu của An')).toBeNull())
    cleanup()
    renderChat(AN)
    expect(mo().queryByText('Câu của An')).toBeNull()
  })

  it('dữ liệu lưu hỏng thì bắt đầu hội thoại mới', () => {
    sessionStorage.setItem('spacex-chat', '{"owner":"","messages":[{"role":"assistant"}]}')

    renderChat()

    expect(mo().getByRole('button', { name: 'Có khóa miễn phí nào không?' })).not.toBeNull()
  })
})
