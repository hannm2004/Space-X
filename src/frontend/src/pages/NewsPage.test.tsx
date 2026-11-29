import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { ARTICLES } from '../newsData'
import ArticlePage from './ArticlePage'
import NewsPage from './NewsPage'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/tin-tuc" element={<NewsPage />} />
        <Route path="/tin-tuc/:articleSlug" element={<ArticlePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Tin tức — dữ liệu', () => {
  it('có ít nhất năm bài, slug không trùng, đủ tiêu đề, tóm tắt, ngày và nội dung', () => {
    expect(ARTICLES.length).toBeGreaterThanOrEqual(5)
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length)
    for (const article of ARTICLES) {
      expect(article.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(article.title.length).toBeGreaterThan(10)
      expect(article.summary.length).toBeGreaterThan(20)
      expect(article.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(article.body).toContain('## ')
    }
  })

  // Trung tâm hư cấu: không nhắc tên đơn vị thật.
  it('không nhắc tên trung tâm hay trường có thật', () => {
    const text = JSON.stringify(ARTICLES)
    expect(text).not.toMatch(/csc|khoa học tự nhiên|đại học|HUTECH/i)
  })
})

describe('NewsPage', () => {
  it('liệt kê bài mới nhất trước, mỗi bài là một liên kết', () => {
    renderAt('/tin-tuc')

    expect(screen.getByRole('heading', { level: 1, name: 'Tin tức' })).not.toBeNull()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(ARTICLES.length)
    const newest = [...ARTICLES].sort((a, b) => b.date.localeCompare(a.date))[0]
    expect(within(items[0]).getByRole('link').getAttribute('href')).toBe(`/tin-tuc/${newest.slug}`)
    expect(within(items[0]).getByRole('heading', { level: 2, name: newest.title })).not.toBeNull()
  })
})

describe('ArticlePage', () => {
  it('hiện tiêu đề, ngày, nội dung và đường về danh sách', () => {
    const article = ARTICLES[0]
    renderAt(`/tin-tuc/${article.slug}`)

    expect(screen.getByRole('heading', { level: 1, name: article.title })).not.toBeNull()
    expect(screen.getByRole('link', { name: /Tất cả tin tức/ }).getAttribute('href')).toBe('/tin-tuc')
    expect(screen.getByText(/Bài viết mẫu/)).not.toBeNull()
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0)
  })

  it('bài không có thì báo không tìm thấy', () => {
    renderAt('/tin-tuc/khong-co')

    expect(screen.getByRole('heading', { level: 1, name: 'Không tìm thấy bài viết' })).not.toBeNull()
  })
})
