import { apiRequest } from './client'
import type { EnrollmentSource } from './orderApi'
import { asList, asNullableString, asNumber, asRecord, asString, BAD_SHAPE } from './parse'

// Quản trị nhóm chương trình và ghi danh (docs/API.md). Quyền Admin do máy chủ kiểm.

export type AdminCategory = { id: number; slug: string; name: string; sortOrder: number; courseCount: number }
export type CategoryInput = { slug: string; name: string; sortOrder: number }

// Module (chương) của một khóa: Admin thêm, sửa, xóa. Xóa module không xóa bài, chỉ bỏ gán.
export type AdminModule = { id: number; courseId: number; title: string; contentMd: string; sortOrder: number }
export type ModuleInput = { title: string; contentMd: string; sortOrder: number }

export type EnrollmentStatus = 'ACTIVE' | 'REVOKED'
export type AdminEnrollment = {
  id: number
  userEmail: string
  userDisplayName: string
  courseId: number
  courseTitle: string
  status: EnrollmentStatus
  source: EnrollmentSource
  grantedByName: string | null
  createdAt: string
}
export type AdminEnrollmentPage = { items: AdminEnrollment[]; page: number; size: number; totalItems: number }
export type AdminEnrollmentFilter = { courseId?: number; status?: EnrollmentStatus; q?: string }

const PAGE_SIZE = 20

function parseCategory(value: unknown): AdminCategory {
  const record = asRecord(value)
  return {
    id: asNumber(record.id),
    slug: asString(record.slug),
    name: asString(record.name),
    sortOrder: asNumber(record.sortOrder),
    courseCount: asNumber(record.courseCount),
  }
}

function parseEnrollment(value: unknown): AdminEnrollment {
  const record = asRecord(value)
  const { status, source } = record
  if (status !== 'ACTIVE' && status !== 'REVOKED') throw new Error(BAD_SHAPE)
  if (source !== 'FREE' && source !== 'ORDER' && source !== 'ADMIN' && source !== 'MIGRATION') {
    throw new Error(BAD_SHAPE)
  }
  return {
    id: asNumber(record.id),
    userEmail: asString(record.userEmail),
    userDisplayName: asString(record.userDisplayName),
    courseId: asNumber(record.courseId),
    courseTitle: asString(record.courseTitle),
    status,
    source,
    grantedByName: asNullableString(record.grantedByName),
    createdAt: asString(record.createdAt),
  }
}

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  return asList(await apiRequest('GET', '/api/admin/categories'), parseCategory)
}

export async function createCategory(input: CategoryInput): Promise<AdminCategory> {
  return parseCategory(await apiRequest('POST', '/api/admin/categories', input))
}

export async function updateCategory(id: number, input: CategoryInput): Promise<AdminCategory> {
  return parseCategory(await apiRequest('PUT', `/api/admin/categories/${id}`, input))
}

export async function deleteCategory(id: number): Promise<void> {
  await apiRequest('DELETE', `/api/admin/categories/${id}`)
}

export async function fetchAdminEnrollments(
  filter: AdminEnrollmentFilter,
  page: number,
): Promise<AdminEnrollmentPage> {
  const params = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) })
  if (filter.courseId !== undefined) params.set('courseId', String(filter.courseId))
  if (filter.status) params.set('status', filter.status)
  if (filter.q) params.set('q', filter.q)
  const record = asRecord(await apiRequest('GET', `/api/admin/enrollments?${params}`))
  return {
    items: asList(record.items, parseEnrollment),
    page: asNumber(record.page),
    size: asNumber(record.size),
    totalItems: asNumber(record.totalItems),
  }
}

export async function grantEnrollment(email: string, courseId: number): Promise<AdminEnrollment> {
  return parseEnrollment(await apiRequest('POST', '/api/admin/enrollments', { email, courseId }))
}

export async function revokeEnrollment(id: number): Promise<AdminEnrollment> {
  return parseEnrollment(await apiRequest('POST', `/api/admin/enrollments/${id}/revoke`))
}

function parseModule(value: unknown): AdminModule {
  const record = asRecord(value)
  return {
    id: asNumber(record.id),
    courseId: asNumber(record.courseId),
    title: asString(record.title),
    contentMd: asString(record.contentMd),
    sortOrder: asNumber(record.sortOrder),
  }
}

export async function fetchAdminModules(courseId: number): Promise<AdminModule[]> {
  return asList(await apiRequest('GET', `/api/admin/courses/${courseId}/modules`), parseModule)
}

export async function createAdminModule(courseId: number, input: ModuleInput): Promise<AdminModule> {
  return parseModule(await apiRequest('POST', `/api/admin/courses/${courseId}/modules`, input))
}

export async function updateAdminModule(id: number, input: ModuleInput): Promise<AdminModule> {
  return parseModule(await apiRequest('PUT', `/api/admin/modules/${id}`, input))
}

export async function deleteAdminModule(id: number): Promise<void> {
  await apiRequest('DELETE', `/api/admin/modules/${id}`)
}
