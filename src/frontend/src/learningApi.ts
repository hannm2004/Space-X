import { apiRequest } from './client'
import { asList, asNullableString, asNumber, asRecord, asString, BAD_SHAPE } from './parse'

// coverImageUrl: ảnh bìa khóa do Admin tải lên (công khai, khách cũng xem được); null khi chưa có, giao diện khi đó vẽ
// hình mặc định.
// lessonCount: số bài đã đăng của khóa (không tính bài nháp).
export type Course = {
  id: number
  slug: string
  title: string
  description: string | null
  coverImageUrl?: string | null
  lessonCount: number
}
// Tham chiếu gọn tới một khóa hoặc một bài: đủ để dựng liên kết và tên hiển thị.
export type ContentRef = { slug: string; title: string }
// coverImageUrl: ảnh bìa do Admin chọn (máy chủ bỏ trường khi bài chưa có ảnh bìa, nên thiếu trường nghĩa là null).
export type LessonSummary = {
  id: number
  slug: string
  title: string
  summary: string | null
  coverImageUrl?: string | null
  // Module chứa bài; thiếu hoặc null là bài chưa gắn module (hiển thị phẳng).
  moduleId?: number | null
}
// course: khóa chứa bài. previous/next: bài đã đăng liền trước/sau trong khóa, null ở bài đầu/cuối khóa.
export type Lesson = LessonSummary & {
  contentMd: string
  course: ContentRef
  previous: ContentRef | null
  next: ContentRef | null
}
// Trang kết quả tìm kiếm: cùng hình dạng phân trang chung của API (docs/API.md); trang đếm từ 0.
export type LessonSearchPage = { items: LessonSummary[]; page: number; size: number; totalItems: number }

// Tiến độ học (docs/API.md): của chính người đang đăng nhập, userId không bao giờ đi qua trình duyệt.
export type ProgressStatus = 'IN_PROGRESS' | 'COMPLETED'
export type ContinueLesson = { id: number; slug: string; title: string }
export type CourseProgress = {
  courseId: number
  courseSlug: string
  courseTitle: string
  completedLessons: number
  totalLessons: number
  percent: number
  // null khi khóa chưa có bài đã đăng hoặc đã học xong hết.
  continueLesson: ContinueLesson | null
}
export type LessonProgress = { lessonId: number; status: ProgressStatus }

// Khớp giá trị mặc định của API; để rõ ràng ở đây thay vì dựa vào mặc định phía máy chủ.
const SEARCH_PAGE_SIZE = 20

function asProgressStatus(value: unknown): ProgressStatus {
  if (value !== 'IN_PROGRESS' && value !== 'COMPLETED') throw new Error(BAD_SHAPE)
  return value
}

export function parseCourse(value: unknown): Course {
  const record = asRecord(value)
  return {
    id: asNumber(record.id),
    slug: asString(record.slug),
    title: asString(record.title),
    description: asNullableString(record.description),
    // Máy chủ cũ chưa có trường này: thiếu coi như null.
    coverImageUrl: record.coverImageUrl === undefined ? null : asNullableString(record.coverImageUrl),
    lessonCount: asNumber(record.lessonCount),
  }
}

function parseContentRef(value: unknown): ContentRef {
  const record = asRecord(value)
  return { slug: asString(record.slug), title: asString(record.title) }
}

function parseLessonSummary(value: unknown): LessonSummary {
  const record = asRecord(value)
  return {
    id: asNumber(record.id),
    slug: asString(record.slug),
    title: asString(record.title),
    summary: asNullableString(record.summary),
    coverImageUrl: record.coverImageUrl === undefined ? null : asNullableString(record.coverImageUrl),
    moduleId: record.moduleId === undefined || record.moduleId === null ? null : asNumber(record.moduleId),
  }
}

function parseLesson(value: unknown): Lesson {
  const record = asRecord(value)
  return {
    ...parseLessonSummary(record),
    contentMd: asString(record.contentMd),
    course: parseContentRef(record.course),
    previous: record.previous === null ? null : parseContentRef(record.previous),
    next: record.next === null ? null : parseContentRef(record.next),
  }
}

function parseSearchPage(value: unknown): LessonSearchPage {
  const record = asRecord(value)
  return {
    items: asList(record.items, parseLessonSummary),
    page: asNumber(record.page),
    size: asNumber(record.size),
    totalItems: asNumber(record.totalItems),
  }
}

function parseContinueLesson(value: unknown): ContinueLesson | null {
  if (value === null) return null
  const record = asRecord(value)
  return { id: asNumber(record.id), slug: asString(record.slug), title: asString(record.title) }
}

function parseCourseProgress(value: unknown): CourseProgress {
  const record = asRecord(value)
  return {
    courseId: asNumber(record.courseId),
    courseSlug: asString(record.courseSlug),
    courseTitle: asString(record.courseTitle),
    completedLessons: asNumber(record.completedLessons),
    totalLessons: asNumber(record.totalLessons),
    percent: asNumber(record.percent),
    continueLesson: parseContinueLesson(record.continueLesson),
  }
}

function parseLessonProgress(value: unknown): LessonProgress {
  const record = asRecord(value)
  return { lessonId: asNumber(record.lessonId), status: asProgressStatus(record.status) }
}

export async function fetchCourses(): Promise<Course[]> {
  return asList(await apiRequest('GET', '/api/courses'), parseCourse)
}

export async function fetchLessons(courseSlug: string): Promise<LessonSummary[]> {
  const path = `/api/courses/${encodeURIComponent(courseSlug)}/lessons`
  return asList(await apiRequest('GET', path), parseLessonSummary)
}

export async function fetchLesson(lessonSlug: string): Promise<Lesson> {
  return parseLesson(await apiRequest('GET', `/api/lessons/${encodeURIComponent(lessonSlug)}`))
}

// Từ khóa đi qua URLSearchParams nên ký tự như & = # không chen thêm tham số.
// `size` mặc định là cỡ trang kết quả; ô gợi ý ở thanh đầu trang chỉ xin vài bài.
export async function searchLessons(
  query: string,
  page: number,
  size: number = SEARCH_PAGE_SIZE,
): Promise<LessonSearchPage> {
  const params = new URLSearchParams({ q: query, page: String(page), size: String(size) })
  return parseSearchPage(await apiRequest('GET', `/api/lessons?${params}`))
}

export async function fetchProgress(): Promise<CourseProgress[]> {
  return asList(await apiRequest('GET', '/api/me/progress'), parseCourseProgress)
}

// Trả về trạng thái máy chủ thật sự đã ghi: gửi IN_PROGRESS cho bài đã COMPLETED vẫn nhận lại COMPLETED
// (bài hoàn thành không bị hạ), nên trang bài dựa vào kết quả này chứ không tự đoán.
export async function recordProgress(lessonId: number, status: ProgressStatus): Promise<LessonProgress> {
  return parseLessonProgress(await apiRequest('PUT', `/api/me/progress/lessons/${lessonId}`, { status }))
}

// "Học lại": xóa tiến độ của chính mình trong khóa. Phản hồi 204 không có nội dung.
export async function restartCourse(courseId: number): Promise<void> {
  await apiRequest('DELETE', `/api/me/progress/courses/${courseId}`)
}
