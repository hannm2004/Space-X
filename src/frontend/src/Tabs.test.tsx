import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Tabs from './Tabs'

const TABS = [
  { id: 'a', label: 'Đề cương', panel: <p>Nội dung đề cương</p> },
  { id: 'b', label: 'Tổng quan', panel: <p>Nội dung tổng quan</p> },
  { id: 'c', label: 'Khác', panel: <p>Nội dung khác</p> },
]

describe('Tabs', () => {
  it('mở sẵn tab đầu tiên; chỉ tab đó nằm trong thứ tự Tab và chỉ nội dung của nó có trong trang', () => {
    render(<Tabs tabs={TABS} />)

    const dau = screen.getByRole('tab', { name: 'Đề cương' })
    expect(dau.getAttribute('aria-selected')).toBe('true')
    expect(dau.tabIndex).toBe(0)
    expect(screen.getByRole('tab', { name: 'Tổng quan' }).tabIndex).toBe(-1)
    expect(screen.getByText('Nội dung đề cương')).not.toBeNull()
    expect(screen.queryByText('Nội dung tổng quan')).toBeNull()
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(dau.id)
  })

  it('bấm tab thì đổi nội dung', () => {
    render(<Tabs tabs={TABS} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Tổng quan' }))

    expect(screen.getByText('Nội dung tổng quan')).not.toBeNull()
    expect(screen.queryByText('Nội dung đề cương')).toBeNull()
    expect(screen.getByRole('tab', { name: 'Tổng quan' }).getAttribute('aria-selected')).toBe('true')
  })

  it('bàn phím: mũi tên phải/trái quay vòng, End và Home nhảy tới tab cuối và đầu, focus theo tab', () => {
    render(<Tabs tabs={TABS} />)
    const tab = (ten: string) => screen.getByRole('tab', { name: ten })

    fireEvent.keyDown(tab('Đề cương'), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tab('Tổng quan'))
    expect(tab('Tổng quan').getAttribute('aria-selected')).toBe('true')

    fireEvent.keyDown(tab('Tổng quan'), { key: 'End' })
    expect(document.activeElement).toBe(tab('Khác'))

    fireEvent.keyDown(tab('Khác'), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tab('Đề cương'))

    fireEvent.keyDown(tab('Đề cương'), { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(tab('Khác'))

    fireEvent.keyDown(tab('Khác'), { key: 'Home' })
    expect(document.activeElement).toBe(tab('Đề cương'))
    expect(screen.getByText('Nội dung đề cương')).not.toBeNull()
  })
})
