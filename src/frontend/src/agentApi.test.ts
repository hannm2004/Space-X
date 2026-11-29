import { beforeEach, describe, expect, it, vi } from 'vitest'
import { askAssistant } from './agentApi'
import { apiRequest } from './client'

vi.mock('./client', async (original) => ({ ...(await original<typeof import('./client')>()), apiRequest: vi.fn() }))

const apiRequestMock = vi.mocked(apiRequest)

const TRA_LOI = {
  answer: 'Có khóa Excel [1].',
  grounded: true,
  citations: [{ n: 1, title: 'Khóa Excel', path: '/khoa-hoc/excel' }],
  cards: [{ slug: 'excel', title: 'Excel', path: '/khoa-hoc/excel', accessType: 'PAID', tuitionVnd: 1500000 }],
  toolCalls: [{ name: 'searchCourses' }],
}

beforeEach(() => {
  apiRequestMock.mockReset()
  apiRequestMock.mockResolvedValue(TRA_LOI)
})

describe('askAssistant', () => {
  it('gửi câu hỏi và lịch sử, trả đủ trích dẫn và thẻ khóa', async () => {
    await expect(askAssistant('Excel?', [{ role: 'user', content: 'Chào' }])).resolves.toEqual(TRA_LOI)

    expect(apiRequestMock).toHaveBeenCalledWith('POST', '/api/agent/ask', {
      message: 'Excel?',
      history: [{ role: 'user', content: 'Chào' }],
    })
  })

  it('chỉ gửi 6 lượt gần nhất và cắt mỗi lượt còn 1000 ký tự', async () => {
    const dai = Array.from({ length: 9 }, (_, i) => ({ role: 'user' as const, content: `${i}${'a'.repeat(1500)}` }))

    await askAssistant('x', dai)

    const body = apiRequestMock.mock.calls[0][2] as { history: { content: string }[] }
    expect(body.history).toHaveLength(6)
    expect(body.history[0].content.startsWith('3')).toBe(true)
    expect(body.history.every((turn) => turn.content.length === 1000)).toBe(true)
  })

  // Đường dẫn trong trả lời trở thành liên kết: chỉ nhận đường dẫn trong ứng dụng.
  it('từ chối đường dẫn ra ngoài ứng dụng', async () => {
    for (const path of ['https://xau.example', '//xau.example', 'javascript:alert(1)', '/\\xau.example']) {
      apiRequestMock.mockResolvedValue({ ...TRA_LOI, citations: [{ n: 1, title: 'x', path }] })
      await expect(askAssistant('x', [])).rejects.toThrow()
      apiRequestMock.mockResolvedValue({ ...TRA_LOI, cards: [{ ...TRA_LOI.cards[0], path }] })
      await expect(askAssistant('x', [])).rejects.toThrow()
    }
  })

  it('từ chối phản hồi sai dạng', async () => {
    for (const bad of [
      { ...TRA_LOI, grounded: 'yes' },
      { ...TRA_LOI, answer: null },
      { ...TRA_LOI, cards: [{ ...TRA_LOI.cards[0], accessType: 'GIFT' }] },
    ]) {
      apiRequestMock.mockResolvedValue(bad)
      await expect(askAssistant('x', [])).rejects.toThrow()
    }
  })
})
