import { Link } from 'react-router'
import { PRIMARY, SECONDARY } from '../buttons'
import { fetchCatalog } from '../catalogApi'
import CourseCover from '../CourseCover'
import LoadError from '../LoadError'
import LoginGate from '../LoginGate'
import { fetchMyCourses, type EnrollmentSource } from '../orderApi'
import ProgressBar from '../ProgressBar'
import { useLoad } from '../useLoad'
import { useMyProgress } from '../useMyProgress'

const SOURCE_LABELS: Record<EnrollmentSource, string> = {
  FREE: 'Miễn phí',
  ORDER: 'Đã mua',
  ADMIN: 'Được cấp',
  MIGRATION: 'Đã học trước đây',
}

function CourseList() {
  const { state, reload } = useLoad(fetchMyCourses, 'my-courses')
  // Tiến độ chỉ là phần phụ: đang tải hoặc lỗi thì danh sách khóa vẫn hiện.
  const progress = useMyProgress()
  const mine = progress.state.kind === 'ok' ? (progress.state.data ?? []) : []
  // Ảnh bìa cũng là phần phụ: lấy từ danh mục công khai, không có thì dùng hình mặc định.
  const catalog = useLoad(async () => fetchCatalog(), 'catalog')
  const courses = catalog.state.kind === 'ok' ? catalog.state.data : []

  if (state.kind === 'loading') {
    return <p className="mt-6 text-muted">Đang tải...</p>
  }
  if (state.kind === 'error') {
    return <LoadError message="Không tải được khóa học của bạn." onRetry={reload} />
  }
  if (state.data.length === 0) {
    return (
      <div className="mt-6">
        <p className="text-lg">Bạn chưa ghi danh khóa nào.</p>
        <Link to="/danh-sach-khoa-hoc" className={`${PRIMARY} mt-4`}>
          Xem danh sách khóa học
        </Link>
      </div>
    )
  }
  return (
    <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {state.data.map((course) => {
        const done = mine.find((p) => p.courseId === course.courseId)
        return (
          <li key={course.courseId} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
            <CourseCover slug={course.courseSlug} coverImageUrl={courses.find((c) => c.slug === course.courseSlug)?.coverImageUrl} />
            <div className="flex flex-1 flex-col p-5">
              <span className="self-start rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                {SOURCE_LABELS[course.source]}
              </span>
              <h2 className="mt-3 text-lg font-bold tracking-tight">
                <Link to={`/khoa-hoc/${encodeURIComponent(course.courseSlug)}`} className="hover:text-accent">
                  {course.courseTitle}
                </Link>
              </h2>
              {done && done.totalLessons > 0 && (
                <div className="mt-3">
                  <ProgressBar percent={done.percent} label={`Tiến độ ${course.courseTitle}`} />
                  <p className="mt-1.5 text-sm text-muted">
                    {done.completedLessons}/{done.totalLessons} bài hoàn thành
                  </p>
                </div>
              )}
              {done?.continueLesson && (
                <Link to={`/bai/${encodeURIComponent(done.continueLesson.slug)}`} className={`${SECONDARY} mt-4 self-start`}>
                  Học tiếp: {done.continueLesson.title}
                </Link>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default function MyCoursesPage() {
  return (
    <LoginGate>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-bold leading-tight tracking-tight">Khóa học của tôi</h1>
        <Link to="/don-hang" className={SECONDARY}>
          Đơn hàng của tôi
        </Link>
      </div>
      <CourseList />
    </LoginGate>
  )
}
