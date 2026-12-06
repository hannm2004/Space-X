import { apiRequest } from './client'
import { asList, asNumber, asRecord, asString } from './parse'

// Module (chương) của đề cương khóa: công khai, chỉ tên và thứ tự. Khóa không có module thì danh sách rỗng.
export type CourseModule = { id: number; title: string; sortOrder: number }

function parseModule(value: unknown): CourseModule {
  const record = asRecord(value)
  return { id: asNumber(record.id), title: asString(record.title), sortOrder: asNumber(record.sortOrder) }
}

export async function fetchModules(courseSlug: string): Promise<CourseModule[]> {
  const path = `/api/courses/${encodeURIComponent(courseSlug)}/modules`
  return asList(await apiRequest('GET', path), parseModule)
}
