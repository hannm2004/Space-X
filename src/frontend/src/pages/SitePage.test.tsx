import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../client'
import { fetchSitePage } from '../siteApi'
import SitePage from './SitePage'

vi.mock('../siteApi', () => ({ fetchSitePage: vi.fn() }))

const fetchMock = vi.mocked(fetchSitePage)

const TRANG = {
  slug: 'huong-dan-thanh-toan',
  title: 'Hướng dẫn thanh toán',
  contentMd: 'Mở đầu.\n\n## Cách đặt mua\n\nBước một.\n\n## Hoàn tiền\n\nThủ công.',
}

function renderPage(path = '/huong-dan-thanh-toan') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SitePage slug="huong-dan-thanh-toan" />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(TRANG)
})

describe('SitePage', () => {
  it('tải nội dung từ máy chủ, có mục lục liên kết tới từng mục', async () => {
    renderPage()

    expect(await screen.findByRole('heading', { level: 1, name: 'Hướng dẫn thanh toán' })).not.toBeNull()
    expect(fetchMock).toHaveBeenCalledWith('huong-dan-thanh-toan')
    expect(screen.getByRole('heading', { level: 2, name: 'Cách đặt mua' }).id).toBe('muc-cach-dat-mua')
    const mucLuc = screen.getByRole('navigation', { name: 'Mục lục' })
    expect(mucLuc.querySelectorAll('a')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Hoàn tiền' }).getAttribute('href')).toBe(
      '/huong-dan-thanh-toan#muc-hoan-tien',
    )
  })

  it('địa chỉ có #mục thì cuộn tới mục đó sau khi tải xong', async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll

    renderPage('/huong-dan-thanh-toan#muc-hoan-tien')

    await screen.findByRole('heading', { level: 2, name: 'Hoàn tiền' })
    await waitFor(() => expect(scroll).toHaveBeenCalled())
    expect((scroll.mock.contexts[0] as Element).id).toBe('muc-hoan-tien')
  })

  it('tải lỗi thì báo lỗi và thử lại được', async () => {
    fetchMock.mockRejectedValueOnce(new ApiError(502, 'x')).mockResolvedValueOnce(TRANG)

    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Hướng dẫn thanh toán' })).not.toBeNull()
  })
})

const LIEN_HE = {
  slug: 'lien-he',
  title: 'Liên hệ',
  contentMd: [
    '**Trung tâm hư cấu.** Không dùng để liên lạc thật.',
    '',
    '## Địa chỉ và điện thoại',
    '',
    '- Địa chỉ: 12 đường Sao Mai',
    '- Email: lienhe@space-x.example',
    '',
    '## Câu hỏi thường gặp',
    '',
    '- **Quên mật khẩu:** email cho quản trị viên.',
    '- **Đơn chưa được xác nhận:** kiểm tra mã đơn.',
    '',
    '## Góp ý',
    '',
    '- Một dòng thường không có nhãn.',
  ].join('\n'),
}

describe('SitePage — trình bày theo mẫu', () => {
  async function renderContact() {
    fetchMock.mockResolvedValue(LIEN_HE)
    const view = render(
      <MemoryRouter initialEntries={['/lien-he']}>
        <SitePage slug="lien-he" />
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { level: 1, name: 'Liên hệ' })
    return view
  }

  it('mỗi mục là một vùng riêng có tên theo tiêu đề; lời mở đầu vẫn hiện', async () => {
    const { container } = await renderContact()

    expect(screen.getByRole('region', { name: 'Địa chỉ và điện thoại' })).not.toBeNull()
    expect(screen.getByRole('region', { name: 'Góp ý' })).not.toBeNull()
    expect(container.textContent).toContain('Không dùng để liên lạc thật.')
  })

  it('danh sách "Nhãn: giá trị" thành ô thông tin, danh sách thường giữ nguyên', async () => {
    await renderContact()

    const diaChi = screen.getByRole('region', { name: 'Địa chỉ và điện thoại' })
    expect([...diaChi.querySelectorAll('dt')].map((dt) => dt.textContent)).toEqual(['Địa chỉ', 'Email'])
    expect(diaChi.querySelectorAll('dd')[1].textContent).toBe('lienhe@space-x.example')
    const gopY = screen.getByRole('region', { name: 'Góp ý' })
    expect(gopY.querySelector('dl')).toBeNull()
    expect(within(gopY).getByRole('listitem').textContent).toBe('Một dòng thường không có nhãn.')
  })

  it('mục câu hỏi thường gặp bấm để mở từng câu', async () => {
    await renderContact()

    const hoiDap = screen.getByRole('region', { name: 'Câu hỏi thường gặp' })
    expect([...hoiDap.querySelectorAll('summary')].map((muc) => muc.textContent)).toEqual([
      'Quên mật khẩu',
      'Đơn chưa được xác nhận',
    ])
    expect(hoiDap.querySelector('details')!.textContent).toContain('Email cho quản trị viên.')
  })

  it('chỉ trang hướng dẫn thanh toán có sơ đồ 4 bước mua khóa', async () => {
    renderPage()

    const quyTrinh = await screen.findByRole('list', { name: 'Quy trình mua khóa học' })
    expect(within(quyTrinh).getAllByRole('listitem')).toHaveLength(4)
  })

  it('trang liên hệ không có sơ đồ mua khóa', async () => {
    await renderContact()

    expect(screen.queryByRole('list', { name: 'Quy trình mua khóa học' })).toBeNull()
  })
})
