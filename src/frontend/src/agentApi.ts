import { asCourseAccessType, type CourseAccessType } from './catalogApi'
import { apiRequest } from './client'
import { asBoolean, asList, asNumber, asRecord, asString, BAD_SHAPE } from './parse'

// Khung chat: POST /api/agent/ask (docs/API.md). Lịch sử hội thoại chỉ nằm ở trình duyệt và được gửi kèm mỗi câu.

export type ChatTurn = { role: 'user' | 'assistant'; content: string }
export type ChatCitation = { n: number; title: string; path: string }
// Thẻ khóa do máy chủ dựng từ database nên giá trên thẻ là giá thật.
export type ChatCard = { slug: string; title: string; path: string; accessType: CourseAccessType; tuitionVnd: number }
export type ChatAnswer = {
  answer: string
  grounded: boolean
  citations: ChatCitation[]
  cards: ChatCard[]
  toolCalls: { name: string }[]
}

// Khớp giới hạn của máy chủ.
const MAX_TURNS = 6
const MAX_TURN_LENGTH = 1000

// Đường dẫn trở thành liên kết nên chỉ nhận đường dẫn trong ứng dụng: một dấu "/" đầu, không phải "//" hay "/\".
function asAppPath(value: unknown): string {
  const path = asString(value)
  if (!/^\/(?![/\\])/.test(path)) throw new Error(BAD_SHAPE)
  return path
}

function parseCitation(value: unknown): ChatCitation {
  const record = asRecord(value)
  return { n: asNumber(record.n), title: asString(record.title), path: asAppPath(record.path) }
}

function parseCard(value: unknown): ChatCard {
  const record = asRecord(value)
  return {
    slug: asString(record.slug),
    title: asString(record.title),
    path: asAppPath(record.path),
    accessType: asCourseAccessType(record.accessType),
    tuitionVnd: asNumber(record.tuitionVnd),
  }
}

// Cũng dùng để kiểm hội thoại đọc lại từ sessionStorage.
export function parseAnswer(value: unknown): ChatAnswer {
  const record = asRecord(value)
  return {
    answer: asString(record.answer),
    grounded: asBoolean(record.grounded),
    citations: asList(record.citations, parseCitation),
    cards: asList(record.cards, parseCard),
    toolCalls: asList(record.toolCalls, (item) => ({ name: asString(asRecord(item).name) })),
  }
}

export async function askAssistant(message: string, history: ChatTurn[]): Promise<ChatAnswer> {
  const recent = history
    .slice(-MAX_TURNS)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, MAX_TURN_LENGTH) }))
  return parseAnswer(await apiRequest('POST', '/api/agent/ask', { message, history: recent }))
}
