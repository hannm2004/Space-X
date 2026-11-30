import { beforeEach, describe, expect, it } from 'vitest'
import { clearChat, loadChat, saveChat, type ChatMessage } from './chatStorage'

const AN = 'an@example.com'
const HOI_THOAI: ChatMessage[] = [{ role: 'user', text: 'Câu một' }]

beforeEach(() => sessionStorage.clear())

describe('chatStorage', () => {
  it('lưu rồi đọc lại đúng hội thoại của người đó', () => {
    saveChat(AN, HOI_THOAI)

    expect(loadChat(AN)).toEqual(HOI_THOAI)
  })

  // Bấm "Xóa hội thoại" ngay khi câu trả lời vừa hiện: effect lưu của lần dựng trước có thể chạy SAU clearChat, rồi
  // mới tới effect của khung đã trống. Lần lưu cuối phải thắng.
  it('lần lưu cũ chạy trễ sau khi xóa không làm hội thoại sống lại', () => {
    saveChat(AN, HOI_THOAI)
    clearChat()
    saveChat(AN, HOI_THOAI)
    saveChat(AN, [])

    expect(sessionStorage.getItem('spacex-chat')).toBeNull()
    expect(loadChat(AN)).toEqual([])
  })
})
