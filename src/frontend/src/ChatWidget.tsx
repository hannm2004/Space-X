import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { askAssistant, type ChatAnswer, type ChatTurn } from './agentApi'
import { PRIMARY, SECONDARY } from './buttons'
import { loadChat, saveChat, type ChatMessage } from './chatStorage'
import { ApiError } from './client'
import { formatVnd } from './courseLabels'
import { errorMessages } from './formErrors'
import { useAuth } from './useAuth'

const MAX_LENGTH = 500
const UNREACHABLE = 'Không kết nối được trợ lý, bạn thử lại nhé.'
const SUGGESTIONS = [
  'Khóa nào cho người mới bắt đầu?',
  'Có khóa miễn phí nào không?',
  'Tôi muốn học Excel thì chọn khóa nào?',
  'Mạng LAN là gì?',
]

type Failure = { message: string; question: string; retry: boolean }

// Không hiện ở khu quản trị và trang đang thanh toán.
function isHiddenOn(pathname: string): boolean {
  return pathname === '/quan-tri' || pathname.startsWith('/quan-tri/') || pathname.startsWith('/don-hang/')
}

function toTurns(messages: ChatMessage[]): ChatTurn[] {
  return messages.map((message) =>
    message.role === 'user'
      ? { role: 'user', content: message.text }
      : { role: 'assistant', content: message.answer.answer },
  )
}

function toFailure(error: unknown, question: string): Failure {
  if (error instanceof ApiError && (error.status === 429 || error.status === 400)) {
    return { message: errorMessages(error, UNREACHABLE).join(' '), question, retry: false }
  }
  return { message: UNREACHABLE, question, retry: true }
}

// Chữ của mô hình hiện như chữ thường (không Markdown, không HTML): nó không tạo được liên kết hay ảnh. Liên kết chỉ
// có ở danh sách nguồn và thẻ khóa do máy chủ dựng.
function Answer({ answer, onNavigate }: { answer: ChatAnswer; onNavigate: () => void }) {
  return (
    <div className="mr-6 rounded-xl border border-line bg-paper p-3">
      <p className="whitespace-pre-line break-words">{answer.answer}</p>
      {answer.citations.length > 0 && (
        <ul aria-label="Nguồn" className="mt-2 space-y-1 text-sm">
          {answer.citations.map((citation) => (
            <li key={citation.n}>
              <Link to={citation.path} onClick={onNavigate} className="link">
                [{citation.n}] {citation.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {answer.cards.length > 0 && (
        <ul aria-label="Khóa học liên quan" className="mt-3 space-y-2">
          {answer.cards.map((card) => (
            <li key={card.slug}>
              <Link
                to={card.path}
                onClick={onNavigate}
                className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 hover:border-accent"
              >
                <span className="font-semibold">{card.title}</span>
                <span className="shrink-0 text-sm font-bold tabular-nums">
                  {card.accessType === 'FREE'
                    ? 'Miễn phí'
                    : card.tuitionVnd > 0
                      ? formatVnd(card.tuitionVnd)
                      : 'Xem trang khóa'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ChatSession({ owner }: { owner: string }) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChat(owner))
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => saveChat(owner, messages), [owner, messages])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  // Cuộn tới tin mới nhất.
  useEffect(() => {
    if (open) endRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open, messages, pending, failure])

  async function ask(question: string, previous: ChatMessage[]) {
    setMessages([...previous, { role: 'user', text: question }])
    setPending(true)
    setFailure(null)
    try {
      const answer = await askAssistant(question, toTurns(previous))
      setMessages((current) => [...current, { role: 'assistant', answer }])
    } catch (error) {
      setFailure(toFailure(error, question))
    }
    setPending(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const question = draft.trim()
    if (question === '' || pending) return
    setDraft('')
    void ask(question, messages)
  }

  function close() {
    setOpen(false)
    toggleRef.current?.focus()
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') close()
  }

  return (
    <>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className={`${PRIMARY} fixed bottom-4 right-4 z-40 rounded-full shadow-lift`}
      >
        Hỏi trợ lý
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Trợ lý SPACE-X"
          onKeyDown={handleKeyDown}
          className="fixed bottom-20 right-4 z-40 flex max-h-[min(36rem,calc(100dvh-7rem))] w-[min(24rem,calc(100vw-2rem))] flex-col rounded-xl border border-line bg-surface shadow-lift"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <p className="font-bold">Trợ lý SPACE-X</p>
            <button type="button" onClick={close} aria-label="Đóng khung chat" className={SECONDARY}>
              Đóng
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">
            <p className="text-sm text-muted">
              Trợ lý AI có thể sai. Đừng nhập thông tin cá nhân. Học phí trên thẻ lấy trực tiếp từ hệ thống.
            </p>
            {owner === '' && (
              <p className="mt-2 text-sm">
                <Link to="/dang-nhap" state={{ from: pathname }} onClick={() => setOpen(false)} className="link">
                  Đăng nhập để hỏi về nội dung bài học
                </Link>
              </p>
            )}
            {messages.length === 0 && (
              <ul aria-label="Câu hỏi gợi ý" className="mt-3 flex flex-col items-start gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <li key={suggestion}>
                    <button type="button" onClick={() => void ask(suggestion, [])} className={SECONDARY}>
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div role="log" aria-label="Hội thoại" className="mt-3 space-y-3">
              {messages.map((message, index) =>
                message.role === 'user' ? (
                  <p key={index} className="ml-6 whitespace-pre-line break-words rounded-xl bg-accent-soft p-3">
                    {message.text}
                  </p>
                ) : (
                  <Answer key={index} answer={message.answer} onNavigate={() => setOpen(false)} />
                ),
              )}
              {pending && <p className="text-sm text-muted">Đang trả lời...</p>}
            </div>
            {failure && (
              <div role="alert" className="mt-3 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-danger">
                <p>{failure.message}</p>
                {failure.retry && (
                  <button
                    type="button"
                    onClick={() => void ask(failure.question, messages.slice(0, -1))}
                    className={`${SECONDARY} mt-2`}
                  >
                    Thử lại
                  </button>
                )}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={submit} className="border-t border-line px-4 py-3">
            <label htmlFor="chat-question" className="sr-only">
              Câu hỏi của bạn
            </label>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id="chat-question"
                value={draft}
                maxLength={MAX_LENGTH}
                placeholder="Nhập câu hỏi"
                onChange={(event) => setDraft(event.target.value)}
                className="field min-w-0 flex-1"
              />
              <button type="submit" disabled={pending} className={PRIMARY}>
                Gửi
              </button>
            </div>
            <p className="mt-1 text-right text-xs text-muted">
              {draft.length}/{MAX_LENGTH}
            </p>
          </form>
        </div>
      )}
    </>
  )
}

// Khung chat nổi ở góc phải dưới. key theo người đăng nhập: đổi người thì dựng lại từ đầu.
export default function ChatWidget() {
  const { state } = useAuth()
  const { pathname } = useLocation()

  if (state.status === 'loading' || isHiddenOn(pathname)) return null
  const owner = state.status === 'authenticated' ? state.user.email : ''
  return <ChatSession key={owner} owner={owner} />
}
