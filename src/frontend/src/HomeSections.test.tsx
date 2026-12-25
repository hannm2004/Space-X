import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { openAssistant } from './assistantContext'
import { fetchCategories, type CatalogCourse } from './catalogApi'
import type { CourseProgress } from './learningApi'
import { AssistantBanner, CategoryTiles, Counters, LatestNews, ResumeBand, WhatYouCanDo } from './HomeSections'

vi.mock('./catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))
vi.mock('./assistantContext', () => ({ openAssistant: vi.fn() }))

const NHOM = [
  { id: 1, slug: 'lap-trinh', name: 'Lập trình' },
  { id: 2, slug: 'thiet-ke-web', name: 'Thiết kế web' },
]

function ve(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

beforeEach(() => {
  vi.mocked(fetchCategories).mockReset()
  vi.mocked(fetchCategories).mockResolvedValue(NHOM)
})

describe('CategoryTiles', () => {
  const khoa = [{ category: NHOM[0] }, { category: NHOM[0] }] as CatalogCourse[]

  it('mỗi lĩnh vực đang có khóa là một ô dẫn tới danh sách đã lọc, kèm số khóa thật; lĩnh vực chưa có khóa không hiện', async () => {
    ve(<CategoryTiles courses={khoa} />)

    const lapTrinh = await screen.findByRole('link', { name: /Lập trình/ })
    expect(lapTrinh.getAttribute('href')).toBe('/danh-sach-khoa-hoc?nhom=lap-trinh')
    expect(within(lapTrinh).getByText('2 khóa học')).not.toBeNull()
    expect(screen.queryByRole('link', { name: /Thiết kế web/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Tất cả' }).getAttribute('href')).toBe('/danh-sach-khoa-hoc')
  })

  it('số cột của lưới theo số thẻ: 4 thẻ thì 4 cột, 3 thẻ thì 3 cột', async () => {
    const nhom = [1, 2, 3, 4].map((id) => ({ id, slug: `nhom-${id}`, name: `Nhóm ${id}` }))
    vi.mocked(fetchCategories).mockResolvedValue(nhom)

    const bon = ve(<CategoryTiles courses={nhom.map((category) => ({ category })) as CatalogCourse[]} />)
    expect((await bon.findAllByRole('listitem')).length).toBe(4)
    expect(bon.getByRole('list').className).toContain('lg:grid-cols-4')
    bon.unmount()

    const ba = ve(<CategoryTiles courses={nhom.slice(0, 3).map((category) => ({ category })) as CatalogCourse[]} />)
    expect((await ba.findAllByRole('listitem')).length).toBe(3)
    expect(ba.getByRole('list').className).toContain('sm:grid-cols-3')
  })

  it('không tải được lĩnh vực thì ẩn cả mục, không báo lỗi', async () => {
    vi.mocked(fetchCategories).mockRejectedValue(new Error('mạng'))

    const { container } = ve(<CategoryTiles courses={khoa} />)

    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(container.textContent).toBe('')
  })
})

describe('WhatYouCanDo', () => {
  it('nêu bốn việc làm được theo đúng thứ tự và có nút tới danh sách khóa', () => {
    ve(<WhatYouCanDo />)

    const muc = within(screen.getByRole('list', { name: 'Các việc làm được' })).getAllByRole('listitem')
    expect(muc.map((li) => li.textContent)).toEqual([
      'Đọc bài ngắn có ví dụ, bảng và mã mẫu, cả trên điện thoại.',
      'Tự kiểm tra bằng câu hỏi trắc nghiệm cuối bài (hiện có ở một số bài).',
      'Lưu tiến độ và bấm "Học tiếp" để vào đúng bài đang dở.',
      'Hỏi trợ lý AI khi vướng, câu trả lời kèm nguồn trích dẫn từ bài học.',
    ])
    expect(screen.getByRole('link', { name: 'Xem tất cả khóa học' }).getAttribute('href')).toBe('/danh-sach-khoa-hoc')
  })
})

describe('AssistantBanner', () => {
  it('nút "Hỏi trợ lý" mở khung chat', () => {
    ve(<AssistantBanner />)

    fireEvent.click(screen.getByRole('button', { name: 'Hỏi trợ lý' }))

    expect(openAssistant).toHaveBeenCalledTimes(1)
  })
})

describe('Counters', () => {
  it('đếm khóa, lĩnh vực, bài và khóa miễn phí từ dữ liệu thật', () => {
    const khoa = [
      { category: NHOM[0], lessonCount: 4, accessType: 'FREE' },
      { category: NHOM[0], lessonCount: 3, accessType: 'PAID' },
      { category: NHOM[1], lessonCount: 5, accessType: 'FREE' },
    ] as CatalogCourse[]
    ve(<Counters courses={khoa} />)

    const so = (nhan: string) => screen.getByText(nhan).nextElementSibling?.textContent
    expect(so('khóa học đang mở')).toBe('3')
    expect(so('lĩnh vực có khóa học')).toBe('2')
    expect(so('bài học đã đăng')).toBe('12')
    expect(so('khóa học miễn phí')).toBe('2')
  })
})

describe('ResumeBand', () => {
  const tienDo = (them: Partial<CourseProgress>): CourseProgress => ({
    courseId: 1,
    courseSlug: 'a',
    courseTitle: 'Khóa A',
    completedLessons: 0,
    totalLessons: 4,
    percent: 0,
    continueLesson: { id: 1, slug: 'bai-1', title: 'Bài 1' },
    ...them,
  })

  it('ưu tiên khóa đã học dở và dẫn thẳng tới bài tiếp theo', () => {
    ve(<ResumeBand progress={[tienDo({ courseTitle: 'Chưa học' }), tienDo({ courseTitle: 'Học dở', completedLessons: 2, percent: 50, continueLesson: { id: 3, slug: 'bai-3', title: 'Bài 3' } })]} />)

    expect(screen.getByText(/Học dở · 2\/4 bài hoàn thành/)).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Vào học tiếp' }).getAttribute('href')).toBe('/bai/bai-3')
  })

  it('không hiện khi mọi khóa đã học xong hoặc không có bài nào để học tiếp', () => {
    const { container } = ve(<ResumeBand progress={[tienDo({ percent: 100, completedLessons: 4, continueLesson: null })]} />)

    expect(container.textContent).toBe('')
  })
})

describe('LatestNews', () => {
  it('hiện ba bài mới nhất, mỗi bài dẫn tới trang bài viết', () => {
    ve(<LatestNews />)

    const links = within(screen.getByRole('list', { name: 'Tin mới' })).getAllByRole('link')
    expect(links).toHaveLength(3)
    for (const link of links) expect(link.getAttribute('href')).toMatch(/^\/tin-tuc\//)
    expect(screen.getByRole('link', { name: 'Tất cả' }).getAttribute('href')).toBe('/tin-tuc')
  })
})

describe('ảnh thật ở trang chủ', () => {
  it('banner trợ lý và khối "Bốn việc" dùng ảnh chụp màn hình thật, có mô tả, kích thước và tải lười', () => {
    ve(
      <>
        <AssistantBanner />
        <WhatYouCanDo />
      </>,
    )

    const chat = screen.getByRole('img', { name: /Khung trợ lý AI.*Nguồn trích dẫn/ })
    expect(chat.getAttribute('src')).toBe('/minh-hoa/tro-ly-trich-dan.webp')
    const kiemTra = screen.getByRole('img', { name: /Tự kiểm tra cuối bài/ })
    expect(kiemTra.getAttribute('src')).toBe('/minh-hoa/tu-kiem-tra.webp')
    for (const anh of [chat, kiemTra]) {
      expect(anh.getAttribute('loading')).toBe('lazy')
      expect(Number(anh.getAttribute('width'))).toBeGreaterThan(0)
      expect(Number(anh.getAttribute('height'))).toBeGreaterThan(0)
    }
  })

  it('ba tin mới nhất có ảnh minh họa tải lười; ảnh lỗi thì còn dải màu và nhãn', () => {
    const { container } = ve(<LatestNews />)

    const anh = Array.from(container.querySelectorAll('img'))
    expect(anh).toHaveLength(3)
    expect(anh.every((img) => img.getAttribute('loading') === 'lazy' && img.getAttribute('src')?.startsWith('/minh-hoa/'))).toBe(true)

    fireEvent.error(anh[0])
    expect(container.querySelectorAll('img')).toHaveLength(2)
    expect(screen.getAllByText(/Tin học văn phòng|Lập trình|An toàn thông tin/).length).toBeGreaterThanOrEqual(3)
  })
})
