import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, type CatalogCourse } from '../catalogApi'
import { ApiError } from '../client'
import { fetchProgress, type CourseProgress } from '../learningApi'
import { AuthContext, type AuthState } from '../useAuth'
import HomePage from './HomePage'

vi.mock('../catalogApi', () => ({ fetchCatalog: vi.fn(), fetchCategories: vi.fn() }))
vi.mock('../learningApi', () => ({ fetchProgress: vi.fn() }))
vi.mock('../api', () => ({ fetchHealth: vi.fn().mockResolvedValue('UP') }))

const fetchCatalogMock = vi.mocked(fetchCatalog)
const fetchProgressMock = vi.mocked(fetchProgress)

const ANONYMOUS: AuthState = { status: 'anonymous' }
const SIGNED_IN: AuthState = {
  status: 'authenticated',
  user: { displayName: 'Nguyễn Văn A', email: 'a@example.com', role: 'LEARNER' },
}

const THIEU_NIEN = { id: 1, slug: 'thieu-nien', name: 'Khóa cho thiếu niên' }
const VAN_PHONG = { id: 4, slug: 'van-phong', name: 'Tin học văn phòng' }

function khoa(id: number, slug: string, title: string, them: Partial<CatalogCourse> = {}): CatalogCourse {
  return {
    id,
    slug,
    title,
    description: null,
    lessonCount: 3,
    category: THIEU_NIEN,
    level: 'BASIC',
    totalHours: 0,
    tuitionVnd: 0,
    accessType: 'PAID',
    ...them,
  }
}

const DANH_SACH = [
  khoa(1, 'tin-hoc-10', 'Tin học 10', { description: 'Khóa lớp 10', lessonCount: 5 }),
  khoa(2, 'tin-hoc-11', 'Tin học 11', { lessonCount: 0 }),
  khoa(3, 'excel', 'Excel nâng cao', {
    category: VAN_PHONG,
    level: 'ADVANCED',
    totalHours: 40,
    tuitionVnd: 1500000,
    lessonCount: 7,
  }),
]

function renderHome(auth: AuthState = ANONYMOUS) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider value={{ state: auth, signIn: vi.fn(), signOut: vi.fn(), updateUser: vi.fn() }}>
        <HomePage />
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

const theKhoa = async (ten: string) => (await screen.findByRole('link', { name: new RegExp(ten) })) as HTMLElement

function tienDo(courseId: number, slug: string, title: string, done: number, total: number): CourseProgress {
  return {
    courseId,
    courseSlug: slug,
    courseTitle: title,
    completedLessons: done,
    totalLessons: total,
    percent: total === 0 ? 0 : Math.floor((done * 100) / total),
    continueLesson: null,
  }
}

beforeEach(() => {
  fetchCatalogMock.mockReset()
  fetchCatalogMock.mockResolvedValue(DANH_SACH)
  fetchProgressMock.mockReset()
  fetchProgressMock.mockResolvedValue([])
})

describe('HomePage', () => {
  it('tiêu đề chính giới thiệu trung tâm SPACE-X', () => {
    fetchCatalogMock.mockReturnValue(new Promise(() => {}))

    renderHome()

    expect(screen.getByRole('heading', { level: 1, name: 'Ôn Tin học dễ hơn, học đến đâu chắc đến đó' })).not.toBeNull()
    expect(screen.getByText('Đang tải danh sách khóa học...')).not.toBeNull()
  })

  it('banner đầu trang có nút tới danh sách khóa ngay bên dưới và hình minh họa chỉ để trang trí', () => {
    fetchCatalogMock.mockReturnValue(new Promise(() => {}))

    renderHome()

    expect(screen.getByRole('link', { name: 'Xem khóa học' }).getAttribute('href')).toBe('/#khoa-hoc')
    const anh = screen.getByTestId('hero-photo')
    expect(anh.getAttribute('aria-hidden')).toBe('true')
    expect(anh.getAttribute('src')).toBe('/minh-hoa/hero.webp')
    expect(anh.getAttribute('loading')).toBeNull()
    expect(anh.getAttribute('width')).toBe('1200')
    // Ảnh lỗi thì quay về hình vẽ.
    fireEvent.error(anh)
    expect(screen.getByTestId('hero-art').getAttribute('aria-hidden')).toBe('true')
  })

  it('không còn nội dung của đề tài cũ: chọn lớp, lớp 6 đến lớp 12, GDPT, miễn phí', async () => {
    const { container } = renderHome()
    await theKhoa('Tin học 10')

    expect(screen.queryByRole('navigation', { name: 'Chọn lớp' })).toBeNull()
    expect(container.textContent).not.toMatch(/lớp 6|lớp 12|GDPT|THCS|THPT/i)
  })

  it('hiện từng khóa có tên, mô tả, liên kết và ảnh bìa', async () => {
    fetchCatalogMock.mockResolvedValue([
      khoa(1, 'a b/c', 'Khóa lạ', { description: 'Mô tả lạ', coverImageUrl: '/api/courses/x/cover?v=1' }),
    ])

    renderHome()

    const the = await theKhoa('Khóa lạ')
    expect(the.getAttribute('href')).toBe('/khoa-hoc/a%20b%2Fc')
    expect(within(the).getByText('Mô tả lạ')).not.toBeNull()
    expect(the.querySelector('img')?.getAttribute('src')).toBe('/api/courses/x/cover?v=1')
  })

  it('thẻ khóa ghi nhóm, trình độ, số giờ và học phí; chưa có học phí thì ghi đang cập nhật', async () => {
    renderHome()

    const excel = await theKhoa('Excel nâng cao')
    expect(within(excel).getByText('Tin học văn phòng')).not.toBeNull()
    expect(within(excel).getByText('Nâng cao')).not.toBeNull()
    expect(within(excel).getByText('40 giờ')).not.toBeNull()
    expect(within(excel).getByText('1.500.000 đ')).not.toBeNull()
    const tin10 = await theKhoa('Tin học 10')
    expect(within(tin10).getByText('Cơ bản')).not.toBeNull()
    expect(within(tin10).getByText('Học phí đang cập nhật')).not.toBeNull()
    expect(within(tin10).queryByText('0 giờ')).toBeNull()
  })

  // Loại khóa quyết định chữ trên thẻ, không phải học phí: khóa miễn phí còn học phí cũ vẫn ghi "Miễn phí".
  it('thẻ khóa trả phí có nút thêm vào giỏ nằm ngoài liên kết; bấm lần nữa thì bỏ ra', async () => {
    localStorage.clear()
    renderHome()
    await theKhoa('Excel nâng cao')

    const nut = screen.getByRole('button', { name: 'Thêm Excel nâng cao vào giỏ' })
    expect(nut.closest('a')).toBeNull()
    fireEvent.click(nut)

    expect(localStorage.getItem('spacex-cart')).toBe('[3]')
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ Excel nâng cao khỏi giỏ' }))
    expect(localStorage.getItem('spacex-cart')).toBe('[]')
    // Khóa chưa có học phí không bỏ giỏ được.
    expect(screen.queryByRole('button', { name: 'Thêm Tin học 10 vào giỏ' })).toBeNull()
  })

  it('thẻ khóa miễn phí ghi "Miễn phí" thay cho học phí', async () => {
    fetchCatalogMock.mockResolvedValue([khoa(1, 'a', 'Khóa mở', { accessType: 'FREE', tuitionVnd: 900000 })])

    renderHome()

    const the = await theKhoa('Khóa mở')
    expect(within(the).getByText('Miễn phí')).not.toBeNull()
    expect(within(the).queryByText('900.000 đ')).toBeNull()
    expect(within(the).queryByText('Học phí đang cập nhật')).toBeNull()
  })

  it('thẻ khóa ghi số bài đã đăng; khóa chưa có bài ghi "Sắp có bài"', async () => {
    renderHome()

    expect(within(await theKhoa('Tin học 10')).getByText('5 bài')).not.toBeNull()
    const chua = await theKhoa('Tin học 11')
    expect(within(chua).getByText('Sắp có bài')).not.toBeNull()
    expect(within(chua).queryByText('0 bài')).toBeNull()
  })

  it('hàng số liệu tính từ dữ liệu thật và đọc đúng thứ tự thuật ngữ rồi định nghĩa', async () => {
    renderHome()

    for (const [nhan, so] of [
      ['khóa học đang mở', '3'],
      ['lĩnh vực có khóa học', '2'],
      ['bài học đã đăng', '12'],
      ['khóa học miễn phí', '0'],
    ]) {
      const dt = await screen.findByText(nhan)
      expect(dt.tagName).toBe('DT')
      expect(dt.nextElementSibling?.tagName).toBe('DD')
      expect(dt.nextElementSibling?.textContent).toBe(so)
    }
  })

  it('mục "Khóa học nổi bật" có nút Tất cả dẫn tới danh sách đầy đủ, không còn nút chọn nhóm', async () => {
    renderHome()
    await theKhoa('Tin học 10')

    const vung = screen.getByRole('region', { name: 'Khóa học nổi bật' })
    expect(within(vung).getByRole('link', { name: 'Tất cả' }).getAttribute('href')).toBe('/danh-sach-khoa-hoc')
    expect(screen.queryByRole('group', { name: 'Chọn nhóm chương trình' })).toBeNull()
  })

  it('chưa có khóa nào thì báo rõ, không để trống', async () => {
    fetchCatalogMock.mockResolvedValue([])

    renderHome()

    expect(await screen.findByText('Chưa có khóa học nào.')).not.toBeNull()
    expect(screen.queryByRole('region', { name: 'Số liệu của trung tâm' })).toBeNull()
  })

  it('lỗi tải thì báo lỗi và bấm Thử lại sẽ tải lại', async () => {
    fetchCatalogMock.mockRejectedValueOnce(new ApiError(0, 'Không kết nối được tới máy chủ'))

    renderHome()

    expect(await screen.findByText('Không tải được danh sách khóa học.')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(await theKhoa('Tin học 10')).not.toBeNull()
    expect(fetchCatalogMock).toHaveBeenCalledTimes(2)
  })

  it('có phần "Bốn việc bạn làm được" nêu những thứ đang có thật: đọc bài, tự kiểm tra, tiến độ, trợ lý', async () => {
    renderHome()

    const vung = await screen.findByRole('region', { name: /Bốn việc bạn làm được/ })
    const muc = within(within(vung).getByRole('list', { name: 'Các việc làm được' })).getAllByRole('listitem')
    expect(muc).toHaveLength(4)
    expect(vung.textContent).toMatch(/Đọc bài ngắn/)
    expect(vung.textContent).toMatch(/Tự kiểm tra/)
    expect(vung.textContent).toMatch(/Lưu tiến độ/)
    expect(vung.textContent).toMatch(/trợ lý AI/)
  })

  it('câu hỏi thường gặp nói đúng hiện trạng: trung tâm hư cấu, tự học, có khóa miễn phí và trả phí, không thu tiền thật', async () => {
    const { container } = renderHome()

    const vung = await screen.findByRole('region', { name: 'Câu hỏi thường gặp' })
    expect(container.querySelector('#hoi-dap')).not.toBeNull()
    expect(vung.querySelectorAll('details')).toHaveLength(6)
    expect(within(vung).getByText('Trung tâm SPACE-X có thật không?')).not.toBeNull()
    expect(within(vung).getByText('Mua khóa học và thanh toán thế nào?')).not.toBeNull()
    expect(vung.textContent).toContain('Học miễn phí')
    expect(vung.textContent).toContain('chuyển khoản')
    expect(vung.textContent).not.toMatch(/đăng ký lớp|đang được xây dựng/i)
    expect(vung.textContent).toContain('không thu tiền thật')
    expect(within(vung).getByRole('link', { name: 'Chính sách bảo mật' }).getAttribute('href')).toBe(
      '/chinh-sach-bao-mat',
    )
  })

  it('khung hỏi đáp chỉ đường tới hướng dẫn thanh toán và liên hệ khi chưa thấy câu trả lời', async () => {
    renderHome()

    const vung = await screen.findByRole('region', { name: 'Câu hỏi thường gặp' })
    const dich = within(vung)
      .getAllByRole('link')
      .map((lienKet) => lienKet.getAttribute('href'))
    expect(dich).toEqual(expect.arrayContaining(['/huong-dan-thanh-toan', '/lien-he']))
  })

  it('câu hỏi quên mật khẩu chỉ tới email quản trị viên, không bảo đăng yêu cầu ở trang góp ý công khai', async () => {
    renderHome()

    const vung = await screen.findByRole('region', { name: 'Câu hỏi thường gặp' })
    const dong = within(vung).getByText('Quên mật khẩu thì làm thế nào?').closest('details')!
    expect(dong.textContent).toContain('lienhe@space-x.example')
    expect(dong.textContent).toMatch(/không đăng yêu cầu này ở trang góp ý công khai/i)
    expect(dong.textContent).not.toMatch(/hãy gửi góp ý/i)
  })

  it('khách thấy lời mời tạo tài khoản, người đã đăng nhập thì không', async () => {
    const { unmount } = renderHome(ANONYMOUS)
    expect((await screen.findByRole('link', { name: 'Tạo tài khoản' })).getAttribute('href')).toBe('/dang-ky')
    unmount()

    renderHome(SIGNED_IN)
    await theKhoa('Tin học 10')
    expect(screen.queryByRole('link', { name: 'Tạo tài khoản' })).toBeNull()
  })
})

describe('HomePage — tiến độ học', () => {
  it('khách chưa đăng nhập: không gọi API tiến độ và không có thanh tiến độ', async () => {
    renderHome(ANONYMOUS)

    await theKhoa('Tin học 10')
    expect(fetchProgressMock).not.toHaveBeenCalled()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('đã đăng nhập: khóa có tiến độ hiện thanh tiến độ và số bài đã hoàn thành của đúng khóa đó', async () => {
    fetchProgressMock.mockResolvedValue([
      tienDo(1, 'tin-hoc-10', 'Tin học 10', 1, 3),
      tienDo(2, 'tin-hoc-11', 'Tin học 11', 0, 0),
    ])

    renderHome(SIGNED_IN)

    const thanh = await screen.findByRole('progressbar', { name: 'Tiến độ Tin học 10' })
    expect(thanh.getAttribute('aria-valuenow')).toBe('33')
    expect(screen.getByText('1/3 bài hoàn thành')).not.toBeNull()
    // Khóa chưa có bài đã đăng thì không có thanh tiến độ.
    expect(screen.queryByRole('progressbar', { name: 'Tiến độ Tin học 11' })).toBeNull()
    expect(fetchProgressMock).toHaveBeenCalledTimes(1)
  })

  it('đã đăng nhập và có bài đang dở: hiện "Học tiếp" dẫn thẳng tới bài đó; chưa học gì thì không hiện', async () => {
    fetchProgressMock.mockResolvedValue([
      { ...tienDo(1, 'tin-hoc-10', 'Tin học 10', 1, 3), continueLesson: { id: 9, slug: 'bai-so-2', title: 'Bài số 2' } },
    ])

    renderHome(SIGNED_IN)

    const vung = await screen.findByRole('region', { name: 'Học tiếp' })
    expect(within(vung).getByText('Bài số 2')).not.toBeNull()
    expect(within(vung).getByRole('link', { name: 'Vào học tiếp' }).getAttribute('href')).toBe('/bai/bai-so-2')
  })

  it('khách chưa đăng nhập không thấy "Học tiếp"', async () => {
    renderHome()
    await theKhoa('Tin học 10')

    expect(screen.queryByRole('region', { name: 'Học tiếp' })).toBeNull()
  })

  it('không tải được tiến độ thì danh sách khóa vẫn hiện bình thường, không báo lỗi chặn trang', async () => {
    fetchProgressMock.mockRejectedValue(new ApiError(500, 'SQLException: bí mật nội bộ'))

    renderHome(SIGNED_IN)

    expect(await theKhoa('Tin học 10')).not.toBeNull()
    await vi.waitFor(() => expect(fetchProgressMock).toHaveBeenCalled())
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(document.body.textContent).not.toContain('SQLException')
  })
})

describe('HomePage — số thẻ khóa ở trang chủ', () => {
  it('chỉ hiện sáu thẻ (ba cột, hai hàng), còn lại xem ở trang danh sách', async () => {
    fetchCatalogMock.mockResolvedValue(
      Array.from({ length: 10 }, (_, i) => khoa(i + 1, `khoa-${i + 1}`, `Khóa số ${i + 1}`)),
    )

    renderHome()

    await screen.findByRole('link', { name: /Khóa số 6/ })
    expect(screen.queryByRole('link', { name: /Khóa số 7/ })).toBeNull()
    const vung = screen.getByRole('region', { name: 'Khóa học nổi bật' })
    expect(within(vung).getByRole('link', { name: 'Tất cả' }).getAttribute('href')).toBe('/danh-sach-khoa-hoc')
  })
})
