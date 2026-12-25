import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchProgress, type CourseProgress, type LessonSummary } from './learningApi'
import LessonOutline from './LessonOutline'

vi.mock('./learningApi', () => ({ fetchProgress: vi.fn() }))

const BAI: LessonSummary[] = [
  { id: 1, slug: 'bai-mot', title: 'Bài một', summary: null },
  { id: 2, slug: 'bai-hai', title: 'Bài hai', summary: null },
  { id: 3, slug: 'bai-ba', title: 'Bài ba', summary: null },
]

const TIEN_DO: CourseProgress = {
  courseId: 7,
  courseSlug: 'tin-hoc-11',
  courseTitle: 'Tin học 11',
  completedLessons: 2,
  totalLessons: 3,
  percent: 67,
  continueLesson: null,
}

const MUC = [
  { id: 'muc-mot', text: 'Mục một' },
  { id: 'muc-hai', text: 'Mục hai' },
  { id: 'muc-kiem-tra-nhanh', text: 'Kiểm tra ngắn' },
]

beforeEach(() => {
  vi.mocked(fetchProgress).mockReset()
  vi.mocked(fetchProgress).mockResolvedValue([TIEN_DO])
})

function renderOutline(props: Partial<React.ComponentProps<typeof LessonOutline>> = {}) {
  return render(
    <MemoryRouter>
      <LessonOutline
        courseSlug="tin-hoc-11"
        currentSlug="bai-hai"
        lessons={BAI}
        sections={MUC}
        activeSectionId="muc-hai"
        {...props}
      />
    </MemoryRouter>,
  )
}

const nav = () => screen.getByRole('navigation', { name: 'Mục lục khóa' })

describe('LessonOutline — tuyến học', () => {
  it('mỗi bài là một ga có số thứ tự; bài đang đọc có aria-current và nhãn chữ "Đang đọc" (không chỉ dựa vào màu)', () => {
    renderOutline()

    const links = within(nav()).getAllByRole('link', { name: /Bài (một|hai|ba)/ })
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/bai/bai-mot', '/bai/bai-hai', '/bai/bai-ba'])
    expect(links.map((l) => l.getAttribute('aria-current'))).toEqual([null, 'page', null])
    expect(within(links[1]).getByText('Đang đọc')).not.toBeNull()
    expect(within(links[0]).queryByText('Đang đọc')).toBeNull()
    expect(links[0].textContent).toContain('1')
    expect(links[2].textContent).toContain('3')
  })

  it('đầu mục lục ghi "x/y bài hoàn thành" lấy từ API tiến độ của đúng khóa', async () => {
    vi.mocked(fetchProgress).mockResolvedValue([
      { ...TIEN_DO, courseSlug: 'khoa-khac', completedLessons: 9, totalLessons: 9 },
      TIEN_DO,
    ])

    renderOutline()

    expect((await within(nav()).findByText('2/3 bài hoàn thành')).textContent).toBe('2/3 bài hoàn thành')
  })

  it('khóa chưa có tiến độ thì ghi 0/y theo số bài đang hiển thị', async () => {
    vi.mocked(fetchProgress).mockResolvedValue([])

    renderOutline()

    expect(await within(nav()).findByText('0/3 bài hoàn thành')).not.toBeNull()
  })

  it('không tải được tiến độ thì bỏ dòng đó, mục lục vẫn dùng được và không báo lỗi', async () => {
    vi.mocked(fetchProgress).mockRejectedValue(new Error('mạng'))

    renderOutline()

    await vi.waitFor(() => expect(fetchProgress).toHaveBeenCalled())
    expect(within(nav()).queryByText(/bài hoàn thành/)).toBeNull()
    expect(within(nav()).getAllByRole('link', { name: /Bài (một|hai|ba)/ })).toHaveLength(3)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('refreshKey đổi (vừa hoàn thành một bài) thì tải lại số bài hoàn thành, và số cũ không biến mất trong lúc chờ', async () => {
    const { rerender } = renderOutline()
    await within(nav()).findByText('2/3 bài hoàn thành')
    let xong!: (value: CourseProgress[]) => void
    vi.mocked(fetchProgress).mockReturnValue(new Promise((resolve) => (xong = resolve)))

    rerender(
      <MemoryRouter>
        <LessonOutline courseSlug="tin-hoc-11" currentSlug="bai-hai" lessons={BAI} sections={MUC} refreshKey={1} />
      </MemoryRouter>,
    )

    expect(within(nav()).getByText('2/3 bài hoàn thành')).not.toBeNull()
    await act(async () => xong([{ ...TIEN_DO, completedLessons: 3 }]))
    expect(await within(nav()).findByText('3/3 bài hoàn thành')).not.toBeNull()
    expect(fetchProgress).toHaveBeenCalledTimes(2)
  })

  it('chỉ liệt kê API không có thông tin từng bài: không bài nào bị đánh dấu "đã xong"', async () => {
    renderOutline()
    await within(nav()).findByText('2/3 bài hoàn thành')

    expect(within(nav()).queryByText(/Đã xong|✓/)).toBeNull()
  })
})

describe('LessonOutline — các mục trong bài hiện tại', () => {
  it('liệt kê mục dưới đúng ga đang đọc, mỗi mục trỏ tới #id, mục đang xem có aria-current="location"', () => {
    renderOutline()

    const list = within(nav()).getByRole('list', { name: 'Trong bài này' })
    const links = within(list).getAllByRole('link')
    expect(links.map((l) => l.textContent)).toEqual(['Mục một', 'Mục hai', 'Kiểm tra ngắn'])
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/#muc-mot', '/#muc-hai', '/#muc-kiem-tra-nhanh'])
    expect(links.map((l) => l.getAttribute('aria-current'))).toEqual([null, 'location', null])
    // Nằm trong cùng mục danh sách với bài đang đọc, không phải với bài khác.
    expect(list.closest('li')!.textContent).toContain('Bài hai')
    expect(list.closest('li')!.textContent).not.toContain('Bài ba')
  })

  it('bài không có mục nào thì không có danh sách con', () => {
    renderOutline({ sections: [] })

    expect(within(nav()).queryByRole('list', { name: 'Trong bài này' })).toBeNull()
  })

  it('đang tải danh sách bài (lessons = null) hoặc rỗng thì không hiện gì', () => {
    const { container } = renderOutline({ lessons: null })
    expect(container.querySelector('nav')).toBeNull()
  })

  it('màn hẹp có nút mở/đóng như cũ', () => {
    renderOutline()

    const nut = within(nav()).getByRole('button', { name: 'Mục lục khóa (3 bài)' })
    expect(nut.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(nut)
    expect(nut.getAttribute('aria-expanded')).toBe('true')
  })
})
