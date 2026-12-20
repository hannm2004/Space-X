import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchLesson, fetchLessons, recordProgress } from '../learningApi'
import LessonPage from './LessonPage'

vi.mock('../learningApi', () => ({ fetchLesson: vi.fn(), fetchLessons: vi.fn(), recordProgress: vi.fn() }))

const BAI = [
  { id: 1, slug: 'bai-mot', title: 'Bài một', summary: null },
  { id: 2, slug: 'bai-hai', title: 'Bài hai', summary: null },
]

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  vi.mocked(fetchLesson).mockResolvedValue({
    id: 2,
    slug: 'bai-hai',
    title: 'Bài hai',
    summary: null,
    contentMd: 'Nội dung bài hai.',
    course: { slug: 'excel', title: 'Excel' },
    previous: null,
    next: null,
  })
  vi.mocked(fetchLessons).mockReset()
  vi.mocked(fetchLessons).mockResolvedValue(BAI)
  vi.mocked(recordProgress).mockResolvedValue({ lessonId: 2, status: 'IN_PROGRESS' })
})

function renderLesson() {
  return render(
    <MemoryRouter initialEntries={['/bai/bai-hai']}>
      <Routes>
        <Route path="/bai/:lessonSlug" element={<LessonPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const mucLuc = () => screen.findByRole('navigation', { name: 'Mục lục khóa' })

describe('LessonPage — mục lục khóa', () => {
  it('liệt kê mọi bài của khóa theo thứ tự, đánh dấu bài đang đọc', async () => {
    renderLesson()

    const links = within(await mucLuc()).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/bai/bai-mot', '/bai/bai-hai'])
    expect(links[0].getAttribute('aria-current')).toBeNull()
    expect(links[1].getAttribute('aria-current')).toBe('page')
    expect(fetchLessons).toHaveBeenCalledWith('excel')
  })

  it('màn hẹp có nút mở và đóng mục lục', async () => {
    renderLesson()

    const nut = within(await mucLuc()).getByRole('button', { name: 'Mục lục khóa (2 bài)' })
    expect(nut.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(nut)
    expect(nut.getAttribute('aria-expanded')).toBe('true')
  })

  it('không tải được mục lục thì vẫn đọc được bài, không báo lỗi', async () => {
    vi.mocked(fetchLessons).mockRejectedValue(new Error('mạng'))

    renderLesson()

    expect(await screen.findByText('Nội dung bài hai.')).not.toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Mục lục khóa' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
