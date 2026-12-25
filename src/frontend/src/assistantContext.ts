import { useSyncExternalStore } from 'react'

// Cầu nối giữa trang bài học và khung chat nổi (hai nơi không cha-con với nhau): trang bài khai báo "đang đọc bài nào"
// và nút "Hỏi trợ lý" ở câu làm sai gửi câu hỏi điền sẵn. Chỉ nằm trong bộ nhớ của trang: rời trang bài là mất, không
// lưu vào đâu và không gửi đi khi người dùng chưa bấm Gửi.

export type LessonAssistantContext = {
  slug: string
  title: string
  /** Ba câu gợi ý theo bài, thay cho gợi ý chung khi ngữ cảnh đang bật. */
  suggestions: readonly string[]
}

// Khớp giới hạn 500 ký tự của máy chủ cho một câu hỏi (AskRequest). Tên bài được kèm vào câu hỏi nên phải tính vào đó.
export const MAX_QUESTION_LENGTH = 500
const MAX_TITLE_LENGTH = 80

// Ba câu gợi ý dùng cho mọi bài (kèm ngữ cảnh bài nên "bài này" đã rõ là bài nào). Ngữ cảnh tắt thì khung chat quay về gợi ý chung.
export const LESSON_SUGGESTIONS: readonly string[] = [
  'Tóm tắt bài này trong ba ý chính.',
  'Cho mình một ví dụ dễ hiểu về bài này.',
  'Mình nên luyện thêm gì sau bài này?',
]

let lesson: LessonAssistantContext | null = null
let draft: { id: number; text: string } | null = null
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setLessonContext(next: LessonAssistantContext | null) {
  if (next === lesson) return
  lesson = next
  emit()
}

export function useLessonContext(): LessonAssistantContext | null {
  return useSyncExternalStore(subscribe, () => lesson)
}

// Mỗi lần gọi là một yêu cầu mới (id tăng) để khung chat biết cần mở và điền, kể cả khi nội dung giống lần trước.
export function askAboutLesson(text: string) {
  draft = { id: (draft?.id ?? 0) + 1, text }
  emit()
}

// Mở khung chat từ nơi khác (banner trợ lý ở trang chủ), không điền sẵn câu hỏi.
export function openAssistant() {
  askAboutLesson('')
}

export function useAssistantDraft(): { id: number; text: string } | null {
  return useSyncExternalStore(subscribe, () => draft)
}

function prefix(title: string): string {
  return `Đang hỏi về bài "${title.slice(0, MAX_TITLE_LENGTH)}": `
}

// Câu gửi lên máy chủ: tên bài (cắt ngắn) + câu người dùng gõ. Màn hình vẫn chỉ hiện câu người dùng gõ.
export function withLessonContext(title: string, question: string): string {
  return prefix(title) + question
}

// Số ký tự tối đa người dùng được gõ khi đang kèm tên bài, để tổng không vượt MAX_QUESTION_LENGTH.
export function maxTypedLength(title: string | null): number {
  return title === null ? MAX_QUESTION_LENGTH : MAX_QUESTION_LENGTH - prefix(title).length
}
