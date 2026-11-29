import { apiRequest } from './client'
import { asRecord, asString } from './parse'

// Trang thông tin do máy chủ giữ (cùng nội dung chatbot dùng để trả lời): GET /api/site/pages/{slug}.
export type SitePageContent = { slug: string; title: string; contentMd: string }

export async function fetchSitePage(slug: string): Promise<SitePageContent> {
  const record = asRecord(await apiRequest('GET', `/api/site/pages/${encodeURIComponent(slug)}`))
  return { slug: asString(record.slug), title: asString(record.title), contentMd: asString(record.contentMd) }
}
