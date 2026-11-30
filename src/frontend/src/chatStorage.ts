import { parseAnswer, type ChatAnswer } from './agentApi'
import { asList, asRecord, asString, BAD_SHAPE } from './parse'

export type ChatMessage = { role: 'user'; text: string } | { role: 'assistant'; answer: ChatAnswer }

// sessionStorage: mất khi đóng thẻ trình duyệt; máy chủ không lưu hội thoại. owner là email người đang đăng nhập
// (rỗng là khách) để người sau trên cùng máy không đọc được hội thoại của người trước.
const KEY = 'spacex-chat'

function parseMessage(value: unknown): ChatMessage {
  const record = asRecord(value)
  if (record.role === 'user') return { role: 'user', text: asString(record.text) }
  if (record.role === 'assistant') return { role: 'assistant', answer: parseAnswer(record.answer) }
  throw new Error(BAD_SHAPE)
}

// Hội thoại của người khác hoặc dữ liệu hỏng thì xóa. Trình duyệt chặn lưu trữ thì coi như chưa có gì.
export function loadChat(owner: string): ChatMessage[] {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (raw === null) return []
    try {
      const record = asRecord(JSON.parse(raw))
      if (record.owner === owner) return asList(record.messages, parseMessage)
    } catch {
      // Dữ liệu hỏng: xóa bên dưới.
    }
    sessionStorage.removeItem(KEY)
  } catch {
    // Không đọc được sessionStorage.
  }
  return []
}

export function clearChat() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Trình duyệt chặn lưu trữ thì cũng không có gì được lưu.
  }
}

// Hội thoại rỗng thì xóa khỏi bộ nhớ chứ không bỏ qua: effect lưu của lần dựng trước có thể chạy sau khi người dùng
// đã bấm "Xóa hội thoại" và ghi lại hội thoại cũ, nên lần lưu cuối (rỗng) phải dọn nó đi.
export function saveChat(owner: string, messages: ChatMessage[]) {
  if (messages.length === 0) {
    clearChat()
    return
  }
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ owner, messages }))
  } catch {
    // Đầy hoặc bị chặn: hội thoại chỉ không được giữ khi tải lại trang.
  }
}
