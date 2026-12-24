import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { askAssistant, type ChatAnswer, type ChatTurn } from './agentApi'
import { maxTypedLength, useAssistantDraft, useLessonContext, withLessonContext } from './assistantContext'
import { SECONDARY } from './buttons'
import { clearChat, loadChat, saveChat, type ChatMessage } from './chatStorage'
import { ApiError } from './client'
import CourseCover from './CourseCover'
import { formatVnd } from './courseLabels'
import { errorMessages } from './formErrors'
import { BotAvatar, CloseIcon, SendIcon, TrashIcon } from './icons'
import { useAuth } from './useAuth'

const UNREACHABLE = 'Không kết nối được trợ lý, bạn thử lại nhé.'
const SUGGESTIONS = [
  'Khóa nào cho người mới bắt đầu?',
  'Có khóa miễn phí nào không?',
  'Thanh toán khóa học thế nào?',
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
    <div className="flex items-start gap-2">
      <BotAvatar className="mt-1 size-7 shrink-0" />
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-line bg-surface p-3 shadow-card">
        <p className="whitespace-pre-line break-words">{answer.answer}</p>
        {answer.citations.length > 0 && (
          <div className="mt-3 border-t border-line pt-2">
            <p aria-hidden="true" className="text-xs font-bold uppercase tracking-wide text-muted">
              Nguồn
            </p>
            <ul aria-label="Nguồn" className="mt-1.5 space-y-1.5 text-sm">
              {answer.citations.map((citation) => (
                <li key={citation.n}>
                  <Link
                    to={citation.path}
                    onClick={onNavigate}
                    className="flex items-start gap-2 rounded-lg bg-sunken px-2.5 py-1.5 text-accent hover:underline"
                  >
                    <span className="font-bold">[{citation.n}]</span> <span>{citation.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {answer.cards.length > 0 && (
          <ul aria-label="Khóa học liên quan" className="mt-3 space-y-2">
            {answer.cards.map((card) => (
              <li key={card.slug}>
                <Link
                  to={card.path}
                  onClick={onNavigate}
                  className="flex items-center gap-3 rounded-xl border border-line bg-surface p-2 hover:border-accent hover:shadow-card"
                >
                  <CourseCover slug={card.slug} className="w-20 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{card.title}</span>
                    <span
                      className={`block text-sm font-bold tabular-nums ${card.accessType === 'FREE' ? 'text-success' : 'text-highlight'}`}
                    >
                      {card.accessType === 'FREE'
                        ? 'Miễn phí'
                        : card.tuitionVnd > 0
                          ? formatVnd(card.tuitionVnd)
                          : 'Xem trang khóa'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Typing() {
  return (
    <div className="flex items-center gap-2">
      <BotAvatar className="size-7 shrink-0" />
      <p className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-line bg-surface px-3 py-2 text-sm text-muted">
        <span aria-hidden="true" className="flex gap-1">
          {[0, 150, 300].map((delay) => (
            <span key={delay} className="size-1.5 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
        <span>Đang trả lời...</span>
      </p>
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
  // Ngữ cảnh bài do trang bài khai báo (assistantContext). Người dùng tắt được; ghi nhớ tắt theo bài, và quên khi rời trang bài.
  const lessonContext = useLessonContext()
  const [contextOffFor, setContextOffFor] = useState<string | null>(null)
  // Rời trang bài thì quên việc đã tắt (đặt lại ngay lúc render, không cần effect).
  if (lessonContext === null && contextOffFor !== null) setContextOffFor(null)
  const activeContext = lessonContext !== null && lessonContext.slug !== contextOffFor ? lessonContext : null
  const maxLength = maxTypedLength(activeContext?.title ?? null)
  const suggestions = activeContext ? activeContext.suggestions : SUGGESTIONS
  const requestedDraft = useAssistantDraft()
  const handledDraft = useRef(requestedDraft?.id ?? 0)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => saveChat(owner, messages), [owner, messages])

  // Câu hỏi điền sẵn từ nút "Hỏi trợ lý" ở câu làm sai: mở khung và điền vào ô nhập, người dùng tự bấm Gửi.
  useEffect(() => {
    if (requestedDraft === null || requestedDraft.id === handledDraft.current) return
    handledDraft.current = requestedDraft.id
    setOpen(true)
    setDraft(requestedDraft.text.slice(0, maxLength))
    inputRef.current?.focus()
  }, [requestedDraft, maxLength])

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
      // Màn hình và lịch sử chỉ có câu người dùng gõ; tên bài chỉ được kèm vào câu gửi đi.
      const message = activeContext ? withLessonContext(activeContext.title, question) : question
      const answer = await askAssistant(message, toTurns(previous))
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

  function reset() {
    setMessages([])
    setFailure(null)
    clearChat()
    inputRef.current?.focus()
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
        className="btn btn-highlight chat-toggle fixed bottom-4 right-4 z-40"
      >
        <BotAvatar className="size-10" />
        {/* Màn hẹp chỉ để hình tròn cho khỏi che nội dung; tên nút vẫn đọc được bằng trình đọc màn hình. */}
        <span className="sr-only sm:not-sr-only">Hỏi trợ lý</span>
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Trợ lý SPACE-X"
          onKeyDown={handleKeyDown}
          className="fixed inset-0 z-40 flex h-full w-full flex-col overflow-hidden bg-surface sm:inset-auto sm:bottom-20 sm:right-4 sm:h-[min(40rem,calc(100dvh-6.5rem))] sm:w-[min(26rem,calc(100vw-2rem))] sm:rounded-2xl sm:border sm:border-line sm:shadow-lift"
        >
          <div className="brand-surface flex items-center gap-3 px-4 py-3">
            <BotAvatar className="size-11 shrink-0 rounded-full ring-2 ring-white/40" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">Trợ lý SPACE-X</p>
              <p className="text-xs text-on-brand-muted">Trả lời kèm nguồn trích dẫn</p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={reset}
                disabled={pending}
                aria-label="Xóa hội thoại"
                title="Xóa hội thoại"
                className="btn btn-on-brand btn-sm"
              >
                <TrashIcon />
              </button>
            )}
            <button type="button" onClick={close} aria-label="Đóng khung chat" title="Đóng" className="btn btn-on-brand btn-sm">
              <CloseIcon />
            </button>
          </div>

          {lessonContext && (
            <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2 text-sm">
              {activeContext ? (
                <>
                  <p className="min-w-0 flex-1">
                    <span className="text-muted">Đang hỏi về bài: </span>
                    <span className="font-semibold">{activeContext.title}</span>
                  </p>
                  <button type="button" onClick={() => setContextOffFor(activeContext.slug)} className="link shrink-0">
                    Tắt ngữ cảnh bài
                  </button>
                </>
              ) : (
                <>
                  <p className="min-w-0 flex-1 text-muted">Đang hỏi chung, không kèm bài đang đọc.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setContextOffFor(null)
                      setDraft((current) => current.slice(0, maxTypedLength(lessonContext.title)))
                    }}
                    className="link shrink-0"
                  >
                    Bật lại ngữ cảnh bài
                  </button>
                </>
              )}
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-paper px-3 py-3">
            <p className="rounded-lg bg-sunken px-3 py-2 text-xs text-muted">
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
              <div className="mt-4 text-center">
                <BotAvatar className="mx-auto size-16" />
                <p className="mt-2 font-semibold">Xin chào! Bạn muốn hỏi gì?</p>
                <ul aria-label="Câu hỏi gợi ý" className="mt-3 flex flex-wrap justify-center gap-2">
                  {suggestions.map((suggestion) => (
                    <li key={suggestion}>
                      <button type="button" onClick={() => void ask(suggestion, [])} className="btn btn-pill btn-sm">
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div role="log" aria-label="Hội thoại" className="mt-3 space-y-3">
              {messages.map((message, index) =>
                message.role === 'user' ? (
                  <div key={index} className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-br-sm bg-accent px-3 py-2 text-on-accent">
                      {message.text}
                    </p>
                  </div>
                ) : (
                  <Answer key={index} answer={message.answer} onNavigate={() => setOpen(false)} />
                ),
              )}
              {pending && <Typing />}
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

          <form onSubmit={submit} className="border-t border-line bg-surface px-3 py-3">
            <label htmlFor="chat-question" className="sr-only">
              Câu hỏi của bạn
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                id="chat-question"
                value={draft}
                maxLength={maxLength}
                placeholder="Nhập câu hỏi"
                autoComplete="off"
                onChange={(event) => setDraft(event.target.value)}
                className="field min-w-0 flex-1"
              />
              <button type="submit" disabled={pending} aria-label="Gửi" title="Gửi" className="btn btn-primary">
                <SendIcon />
              </button>
            </div>
            <p className="mt-1 text-right text-xs text-muted">
              {draft.length}/{maxLength}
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
