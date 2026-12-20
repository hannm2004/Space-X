import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MarkdownContent from './MarkdownContent'

const BAI = '```python\nprint("chào")\n```'

afterEach(() => vi.unstubAllGlobals())

describe('khối mã trong bài', () => {
  it('ghi tên ngôn ngữ và có nút sao chép đúng đoạn mã', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    render(<MarkdownContent source={BAI} />)

    expect(screen.getByText('python')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }))
    expect(await screen.findByRole('button', { name: 'Đã chép' })).not.toBeNull()
    expect(writeText).toHaveBeenCalledWith('print("chào")\n')
  })

  it('trình duyệt không cho chép thì nói rõ, không im lặng', async () => {
    vi.stubGlobal('navigator', {})

    render(<MarkdownContent source={BAI} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }))

    expect(await screen.findByRole('button', { name: 'Không chép được' })).not.toBeNull()
  })

  it('mã trong câu thì không có nút sao chép', () => {
    render(<MarkdownContent source="Dùng hàm `print` để in." />)

    expect(screen.queryByRole('button')).toBeNull()
  })
})
