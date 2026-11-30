import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { fetchAdminCourses, type AdminCourse } from '../adminApi'
import {
  fetchAdminEnrollments,
  grantEnrollment,
  revokeEnrollment,
  type AdminEnrollment,
  type AdminEnrollmentFilter,
  type EnrollmentStatus,
} from '../adminCatalogApi'
import AdminGate from '../AdminGate'
import { CARD, DANGER, SECONDARY, SUCCESS_BOX } from '../adminUi'
import { PRIMARY } from '../buttons'
import { errorMessages } from '../formErrors'
import { ErrorAlert, SubmitButton, TextField } from '../FormParts'
import LoadError from '../LoadError'
import type { EnrollmentSource } from '../orderApi'
import { formatDateTime } from '../orderLabels'
import { useLoad } from '../useLoad'

const PATH = '/quan-tri/ghi-danh'

const STATUS_LABELS: Record<EnrollmentStatus, string> = { ACTIVE: 'Đang học', REVOKED: 'Đã thu hồi' }

const SOURCE_LABELS: Record<EnrollmentSource, string> = {
  FREE: 'Học miễn phí',
  ORDER: 'Mua bằng đơn hàng',
  ADMIN: 'Cấp tay',
  MIGRATION: 'Chuyển từ dữ liệu cũ',
}

// Chỉ nhận số nguyên không âm; giá trị lạ trên địa chỉ trang thì bỏ qua.
function parseNumber(raw: string | null): number | undefined {
  return raw !== null && /^\d{1,9}$/.test(raw) ? Number(raw) : undefined
}

function readFilter(params: URLSearchParams): AdminEnrollmentFilter {
  const filter: AdminEnrollmentFilter = {}
  const courseId = parseNumber(params.get('khoa'))
  if (courseId !== undefined) filter.courseId = courseId
  const status = params.get('trangThai')
  if (status === 'ACTIVE' || status === 'REVOKED') filter.status = status
  const q = (params.get('q') ?? '').trim()
  if (q !== '') filter.q = q
  return filter
}

function href(filter: AdminEnrollmentFilter, page: number): string {
  const params = new URLSearchParams()
  if (filter.courseId !== undefined) params.set('khoa', String(filter.courseId))
  if (filter.status) params.set('trangThai', filter.status)
  if (filter.q) params.set('q', filter.q)
  if (page > 0) params.set('page', String(page))
  const search = params.toString()
  return search === '' ? PATH : `${PATH}?${search}`
}

function GrantForm({ courses, onGranted }: { courses: AdminCourse[]; onGranted: () => void }) {
  const [email, setEmail] = useState('')
  const [courseId, setCourseId] = useState('')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const value = email.trim()
    if (value === '' || courseId === '') {
      setMessages(['Hãy nhập email và chọn khóa học.'])
      return
    }
    setBusy(true)
    setMessages([])
    try {
      await grantEnrollment(value, Number(courseId))
      setEmail('')
      onGranted()
    } catch (error) {
      setMessages(errorMessages(error, 'Không cấp được quyền. Hãy thử lại.'))
    }
    setBusy(false)
  }

  return (
    <form aria-label="Cấp quyền học" onSubmit={handleSubmit} noValidate className="space-y-3">
      <TextField id="grant-email" label="Email người học" type="email" value={email} onChange={setEmail} />
      <div>
        <label htmlFor="grant-course" className="block text-sm font-semibold">
          Khóa học
        </label>
        <select id="grant-course" value={courseId} onChange={(event) => setCourseId(event.target.value)} className="field mt-1">
          <option value="">Chọn khóa</option>
          {/* Khóa nháp chưa mở cho người học nên không cấp được. */}
          {courses
            .filter((course) => course.status !== 'DRAFT')
            .map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
        </select>
      </div>
      <ErrorAlert messages={messages} />
      <SubmitButton pending={busy} label="Cấp quyền" pendingLabel="Đang cấp..." />
    </form>
  )
}

function FilterForm({ courses, initial }: { courses: AdminCourse[]; initial: AdminEnrollmentFilter }) {
  const navigate = useNavigate()
  const [courseId, setCourseId] = useState(initial.courseId === undefined ? '' : String(initial.courseId))
  const [status, setStatus] = useState<string>(initial.status ?? '')
  const [q, setQ] = useState(initial.q ?? '')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const filter: AdminEnrollmentFilter = { q: q.trim() }
    if (courseId !== '') filter.courseId = Number(courseId)
    if (status === 'ACTIVE' || status === 'REVOKED') filter.status = status
    navigate(href(filter, 0))
  }

  return (
    <form role="search" onSubmit={handleSubmit} className="flex flex-wrap items-end gap-4">
      <div className="min-w-0 max-w-full">
        <label htmlFor="enrollment-course" className="block text-sm font-semibold">
          Lọc theo khóa
        </label>
        <select
          id="enrollment-course"
          value={courseId}
          onChange={(event) => setCourseId(event.target.value)}
          className="field mt-1 max-w-full"
        >
          <option value="">Mọi khóa</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="enrollment-status" className="block text-sm font-semibold">
          Trạng thái
        </label>
        <select id="enrollment-status" value={status} onChange={(event) => setStatus(event.target.value)} className="field mt-1">
          <option value="">Tất cả</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-0 flex-1">
        <label htmlFor="enrollment-search" className="block text-sm font-semibold">
          Email hoặc tên
        </label>
        <input
          id="enrollment-search"
          type="search"
          value={q}
          maxLength={100}
          onChange={(event) => setQ(event.target.value)}
          className="field mt-1"
        />
      </div>
      <button type="submit" className={PRIMARY}>
        Lọc
      </button>
    </form>
  )
}

function EnrollmentRow({ initial }: { initial: AdminEnrollment }) {
  const [enrollment, setEnrollment] = useState(initial)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])
  const active = enrollment.status === 'ACTIVE'
  // Quyền mua bằng đơn phải đi qua hoàn tiền để đơn và quyền học không lệch nhau.
  const bought = enrollment.source === 'ORDER'

  async function revoke() {
    if (busy) return
    setBusy(true)
    setMessages([])
    try {
      setEnrollment(await revokeEnrollment(enrollment.id))
      setConfirming(false)
    } catch (error) {
      setMessages(errorMessages(error, 'Không thu hồi được quyền. Hãy thử lại.'))
    }
    setBusy(false)
  }

  return (
    <li className={CARD}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold">{enrollment.courseTitle}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${active ? 'bg-success-soft text-success' : 'bg-sunken text-muted'}`}
        >
          {STATUS_LABELS[enrollment.status]}
        </span>
      </div>
      <p className="mt-1 break-all text-sm">{`${enrollment.userDisplayName} · ${enrollment.userEmail}`}</p>
      <p className="mt-1 text-sm text-muted">
        {SOURCE_LABELS[enrollment.source]}
        {enrollment.grantedByName && ` bởi ${enrollment.grantedByName}`}
        {` · ${formatDateTime(enrollment.createdAt)}`}
      </p>

      {active && bought && (
        <Link
          to={`/quan-tri/don-hang?${new URLSearchParams({ q: enrollment.userEmail })}`}
          className={`${SECONDARY} mt-3`}
        >
          Hoàn tiền ở trang đơn hàng
        </Link>
      )}
      {active && !bought && !confirming && (
        <button
          type="button"
          aria-label={`Thu hồi quyền của ${enrollment.userEmail} ở khóa ${enrollment.courseTitle}`}
          onClick={() => setConfirming(true)}
          className={`${SECONDARY} mt-3`}
        >
          Thu hồi quyền
        </button>
      )}
      {active && !bought && confirming && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm">Người học mất quyền đọc bài của khóa trả phí. Tiến độ học được giữ lại.</p>
          <button type="button" disabled={busy} onClick={revoke} className={DANGER}>
            Xác nhận thu hồi
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setConfirming(false)
              setMessages([])
            }}
            className={SECONDARY}
          >
            Hủy
          </button>
        </div>
      )}
      {messages.length > 0 && (
        <div className="mt-3">
          <ErrorAlert messages={messages} />
        </div>
      )}
    </li>
  )
}

function EnrollmentList({ filter, page, version }: { filter: AdminEnrollmentFilter; page: number; version: number }) {
  const { state, reload } = useLoad(() => fetchAdminEnrollments(filter, page), `${href(filter, page)}#${version}`)

  if (state.kind === 'loading') {
    return <p className="mt-6 text-muted">Đang tải...</p>
  }
  if (state.kind === 'error') {
    return <LoadError message="Không tải được danh sách ghi danh." onRetry={reload} />
  }
  const result = state.data
  if (result.items.length === 0) {
    return (
      <div className="mt-6">
        <p className="text-lg">Không có ghi danh phù hợp.</p>
        {page > 0 && (
          <Link to={href(filter, 0)} className={`${SECONDARY} mt-3`}>
            Về trang đầu
          </Link>
        )}
      </div>
    )
  }
  const totalPages = Math.ceil(result.totalItems / result.size)
  return (
    <>
      <p className="mt-6 text-muted">{`Tìm thấy ${result.totalItems} ghi danh`}</p>
      <ul className="mt-4 space-y-3">
        {result.items.map((enrollment) => (
          <EnrollmentRow key={`${enrollment.id}-${version}`} initial={enrollment} />
        ))}
      </ul>
      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-6 flex items-center gap-4">
          {result.page > 0 && (
            <Link to={href(filter, result.page - 1)} className={SECONDARY}>
              Trang trước
            </Link>
          )}
          <span>{`Trang ${result.page + 1} / ${totalPages}`}</span>
          {result.page + 1 < totalPages && (
            <Link to={href(filter, result.page + 1)} className={SECONDARY}>
              Trang sau
            </Link>
          )}
        </nav>
      )}
    </>
  )
}

function EnrollmentsContent() {
  const [params] = useSearchParams()
  const filter = readFilter(params)
  const page = parseNumber(params.get('page')) ?? 0
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  // Danh sách khóa cho hai ô chọn; lỗi tải thì ô chọn trống, danh sách ghi danh vẫn dùng được.
  const courses = useLoad(fetchAdminCourses, 'courses')
  const courseList = courses.state.kind === 'ok' ? courses.state.data : []

  return (
    <>
      <section className={`${CARD} mt-6 max-w-xl`}>
        <h2 className="mb-3 text-lg font-semibold">Cấp quyền cho một người</h2>
        <GrantForm
          courses={courseList}
          onGranted={() => {
            setNotice('Đã cấp quyền học.')
            setVersion((current) => current + 1)
          }}
        />
        {courses.state.kind === 'error' && (
          <LoadError message="Không tải được danh sách khóa." onRetry={courses.reload} />
        )}
      </section>
      {notice && (
        <p role="status" className={SUCCESS_BOX}>
          {notice}
        </p>
      )}
      <div className="mt-8">
        {/* key gồm cả số khóa đã tải để ô chọn khóa nhận đúng giá trị trên địa chỉ trang */}
        <FilterForm key={`${href(filter, 0)}#${courseList.length}`} courses={courseList} initial={filter} />
      </div>
      <EnrollmentList filter={filter} page={page} version={version} />
    </>
  )
}

export default function AdminEnrollmentsPage() {
  return (
    <AdminGate>
      <h1 className="text-4xl font-bold leading-tight tracking-tight">Ghi danh</h1>
      <p className="mt-2 text-muted">Ai đang được học khóa nào, từ nguồn nào. Cấp tay được ghi lại người cấp.</p>
      <EnrollmentsContent />
    </AdminGate>
  )
}
