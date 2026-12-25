import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import CourseCover from './CourseCover'

function cover(container: HTMLElement) {
  return container.querySelector('[data-testid="course-cover"]') as HTMLElement
}

describe('CourseCover', () => {
  it('có ảnh bìa thì hiện ảnh đó (trang trí, không đọc thành chữ vì tên khóa nằm ngay bên cạnh)', () => {
    const { container } = render(<CourseCover slug="tin-hoc-10" coverImageUrl="/api/courses/tin-hoc-10/cover?v=1" />)

    const img = container.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('src')).toBe('/api/courses/tin-hoc-10/cover?v=1')
    expect(img.getAttribute('alt')).toBe('')
    expect(cover(container).dataset.kind).toBe('image')
  })

  it('mặc định tải lười và có sẵn width/height để trình duyệt giữ chỗ, không làm trang nhảy', () => {
    const { container } = render(<CourseCover slug="tin-hoc-10" coverImageUrl="/api/courses/tin-hoc-10/cover?v=1" />)

    const img = container.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('width')).toBe('320')
    expect(img.getAttribute('height')).toBe('180')
  })

  it('priority (ảnh ở đầu trang) thì tải ngay và ưu tiên cao thay vì tải lười', () => {
    const { container } = render(
      <CourseCover slug="tin-hoc-10" coverImageUrl="/api/courses/tin-hoc-10/cover?v=1" priority />,
    )

    const img = container.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('loading')).toBe('eager')
    expect(img.getAttribute('fetchpriority')).toBe('high')
  })

  const nhan = (slug: string) =>
    render(<CourseCover slug={slug} sitePhoto={false} />).container.querySelector('[data-testid="cover-label"]')?.textContent

  it('chưa có ảnh bìa thì hiện hình mặc định mang tên trung tâm và nhãn đọc được của khóa', () => {
    const { container } = render(<CourseCover slug="tin-hoc-5" coverImageUrl={null} />)

    expect(container.querySelector('img')).toBeNull()
    expect(cover(container).dataset.kind).toBe('generated')
    expect(cover(container).textContent).toContain('SPACE-X')
    expect(cover(container).textContent).toContain('Lớp 5')
  })

  it('thiếu coverImageUrl (máy chủ cũ) cũng dùng hình mặc định', () => {
    const { container } = render(<CourseCover slug="excel" />)

    expect(cover(container).dataset.kind).toBe('generated')
    expect(cover(container).textContent).toContain('Excel')
  })

  it('khóa nói về một công cụ thì nhãn là tên công cụ đó', () => {
    expect(nhan('python-co-ban')).toBe('Python')
    expect(nhan('sql-nhap-mon')).toBe('SQL')
    expect(nhan('excel-van-phong')).toBe('Excel')
    expect(nhan('thiet-ke-web-voi-react')).toBe('React')
  })

  it('không có công cụ cụ thể thì nhãn là tên chủ đề bằng tiếng Việt, không ghép chữ tắt', () => {
    expect(nhan('mang-may-tinh-co-ban')).toBe('Mạng máy tính')
    expect(nhan('phan-tich-du-lieu')).toBe('Dữ liệu')
    expect(nhan('lap-trinh-can-ban')).toBe('Lập trình')
    expect(nhan('ai-cho-nguoi-di-lam')).toBe('Trí tuệ AI')
    expect(nhan('ky-nang-so')).toBe('Tin học')
  })

  it('hình mặc định của cùng một khóa luôn giống nhau, của hai khóa thì khác nhau', () => {
    const a = render(<CourseCover slug="tin-hoc-4" />)
    const b = render(<CourseCover slug="tin-hoc-4" />)
    const c = render(<CourseCover slug="tin-hoc-5" />)

    expect(cover(a.container).innerHTML).toBe(cover(b.container).innerHTML)
    expect(cover(a.container).innerHTML).not.toBe(cover(c.container).innerHTML)
  })

  it('ảnh bìa bị lỗi tải thì chuyển sang hình mặc định thay vì để ảnh hỏng', () => {
    const { container } = render(<CourseCover slug="tin-hoc-10" coverImageUrl="/api/courses/tin-hoc-10/cover?v=1" />)

    // Ảnh Admin lỗi thì xuống ảnh minh họa theo slug; ảnh minh họa cũng lỗi thì xuống hình vẽ.
    fireEvent.error(container.querySelector('img') as HTMLImageElement)
    expect(cover(container).dataset.kind).toBe('photo')
    fireEvent.error(container.querySelector('img') as HTMLImageElement)

    expect(container.querySelector('img')).toBeNull()
    expect(cover(container).dataset.kind).toBe('generated')
  })

  it('chưa có ảnh Admin thì dùng ảnh minh họa theo slug, khóa phổ thông có nhãn lớp trên ảnh', () => {
    const { container } = render(<CourseCover slug="tin-hoc-6" />)

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/minh-hoa/tin-hoc-6.webp')
    expect(cover(container).dataset.kind).toBe('photo')
    expect(container.querySelector('[data-testid="cover-label"]')?.textContent).toBe('Lớp 6')
  })

  it('khóa công cụ có ảnh minh họa nhưng không có nhãn lớp; khóa chưa có ảnh vẫn vẽ hình mặc định', () => {
    const py = render(<CourseCover slug="python-co-ban" />)
    expect(py.container.querySelector('img')?.getAttribute('src')).toBe('/minh-hoa/python-co-ban.webp')
    expect(py.container.querySelector('[data-testid="cover-label"]')).toBeNull()

    const khac = render(<CourseCover slug="excel-thuc-hanh" />)
    expect(cover(khac.container).dataset.kind).toBe('generated')
  })

  it('sitePhoto={false} (trang quản trị) thì không lấy ảnh minh họa', () => {
    const { container } = render(<CourseCover slug="tin-hoc-6" sitePhoto={false} />)

    expect(container.querySelector('img')).toBeNull()
    expect(cover(container).dataset.kind).toBe('generated')
  })

  it('đổi sang đường dẫn ảnh mới thì thử hiện ảnh lại, dù ảnh cũ đã lỗi', () => {
    const { container, rerender } = render(
      <CourseCover slug="tin-hoc-10" coverImageUrl="/api/courses/tin-hoc-10/cover?v=1" />,
    )
    fireEvent.error(container.querySelector('img') as HTMLImageElement)

    rerender(<CourseCover slug="tin-hoc-10" coverImageUrl="/api/courses/tin-hoc-10/cover?v=2" />)

    expect(container.querySelector('img')?.getAttribute('src')).toBe('/api/courses/tin-hoc-10/cover?v=2')
  })

  it('hình mặc định vẽ biểu tượng theo chủ đề đoán từ slug', () => {
    const chuDe = (slug: string) =>
      render(<CourseCover slug={slug} sitePhoto={false} />).container.querySelector('[data-topic]')?.getAttribute('data-topic')

    expect(chuDe('excel-nang-cao')).toBe('sheet')
    expect(chuDe('word-van-phong')).toBe('document')
    expect(chuDe('mang-may-tinh-co-ban')).toBe('network')
    expect(chuDe('lap-trinh-python')).toBe('code')
    expect(chuDe('phan-tich-du-lieu')).toBe('data')
    expect(chuDe('ai-cho-nguoi-di-lam')).toBe('ai')
    expect(chuDe('tin-hoc-10')).toBe('computer')
    // "ai" phải là cả một từ: "hai-bai-tap" không phải khóa trí tuệ nhân tạo.
    expect(chuDe('hai-bai-tap')).toBe('computer')
  })

  it('nhận className để nơi dùng đặt cỡ và khung', () => {
    const { container } = render(<CourseCover slug="tin-hoc-10" className="w-28 border" />)

    expect(cover(container).className).toContain('w-28')
  })
})
