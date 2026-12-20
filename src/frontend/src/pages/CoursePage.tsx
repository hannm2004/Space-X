import { Link, useParams } from 'react-router'
import { SECONDARY } from '../buttons'
import { fetchCatalog } from '../catalogApi'
import { ApiError } from '../client'
import CourseCover from '../CourseCover'
import { LEVEL_LABELS } from '../courseLabels'
import CoursePurchasePanel from '../CoursePurchasePanel'
import CourseProgressPanel from '../CourseProgressPanel'
import LessonThumb from '../LessonThumb'
import LoadError from '../LoadError'
import RelatedCourses from '../RelatedCourses'
import { fetchLessons, type LessonSummary } from '../learningApi'
import { fetchModules, type CourseModule } from '../moduleApi'
import { useAuth } from '../useAuth'
import { useLoad } from '../useLoad'
import { useMyCourses } from '../useMyCourses'
import { useMyProgress } from '../useMyProgress'

type LessonGroup = { key: string; title: string | null; lessons: LessonSummary[] }

// Nhóm bài theo module (theo thứ tự module); module chưa có bài đã đăng thì bỏ qua, bài chưa gắn module (hoặc gắn module
// không còn trong danh sách) gom vào "Bài khác" ở cuối. Khóa không có module thì một nhóm không tiêu đề: hiển thị phẳng.
function groupLessons(lessons: LessonSummary[], modules: CourseModule[]): LessonGroup[] {
  if (modules.length === 0) return [{ key: 'tat-ca', title: null, lessons }]
  const known = new Set(modules.map((m) => m.id))
  const groups: LessonGroup[] = [...modules]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
    .map((m) => ({ key: `module-${m.id}`, title: m.title, lessons: lessons.filter((l) => l.moduleId === m.id) }))
    .filter((g) => g.lessons.length > 0)
  const others = lessons.filter((l) => l.moduleId == null || !known.has(l.moduleId))
  if (others.length > 0) {
    // Mọi bài chưa gắn module (không bài nào thuộc module nào): vẫn là danh sách phẳng, không cần tiêu đề.
    groups.push({ key: 'bai-khac', title: groups.length > 0 ? 'Bài khác' : null, lessons: others })
  }
  return groups
}

export default function CoursePage() {
  const { courseSlug = '' } = useParams()
  const { state, reload } = useLoad(async () => {
    const [courses, lessons] = await Promise.all([fetchCatalog(), fetchLessons(courseSlug)])
    return { courses, course: courses.find((c) => c.slug === courseSlug) ?? null, lessons }
  }, courseSlug)
  // Module tải riêng và chịu lỗi: không tải được thì bài hiển thị phẳng, không làm hỏng cả trang.
  const modulesLoad = useLoad(() => fetchModules(courseSlug).catch(() => [] as CourseModule[]), courseSlug)
  // Hook phải gọi trước các return sớm bên dưới. Tiến độ tải riêng: lỗi tiến độ không làm mất danh sách bài.
  const progress = useMyProgress()
  const myCourses = useMyCourses()
  // Ảnh chỉ xem được khi đã đăng nhập (D19), nên khách không thấy ảnh bìa thay vì thấy ảnh hỏng.
  const { state: auth } = useAuth()
  const showCovers = auth.status === 'authenticated'

  // Chờ cả module để danh sách bài không nhảy từ phẳng sang nhóm.
  if (state.kind === 'loading' || modulesLoad.state.kind === 'loading') {
    return <p className="text-muted">Đang tải khóa học...</p>
  }
  if (state.kind === 'error') {
    if (state.error instanceof ApiError && state.error.status === 404) {
      return (
        <>
          <h1 className="text-4xl font-bold tracking-tight">Không tìm thấy khóa học</h1>
          <Link to="/" className={`${SECONDARY} mt-6`}>
            Về trang chủ
          </Link>
        </>
      )
    }
    return <LoadError message="Không tải được khóa học." onRetry={reload} />
  }

  const { courses, course, lessons } = state.data
  const groups = groupLessons(lessons, modulesLoad.state.kind === 'ok' ? modulesLoad.state.data : [])
  // Khóa đã lưu trữ không có trong danh mục công khai nhưng người còn quyền học vẫn mở được: lấy tên từ ghi danh.
  const mine = myCourses.state.kind === 'ok' ? myCourses.state.data?.find((c) => c.courseSlug === courseSlug) : undefined
  const title = course?.title ?? mine?.courseTitle ?? courseSlug
  const enrolled =
    myCourses.state.kind === 'ok' && (myCourses.state.data?.some((c) => c.courseId === course?.id) ?? false)
  // Chỉ nhắc "mở sau khi mua" khi đã biết chắc người xem chưa có quyền: khách, hoặc học viên chưa ghi danh.
  const locked =
    course?.accessType === 'PAID' &&
    !enrolled &&
    (auth.status === 'anonymous' ||
      (auth.status === 'authenticated' && auth.user.role !== 'ADMIN' && myCourses.state.kind === 'ok'))

  return (
    <>
      {/* Đầu trang tràn viền: tên, mô tả và thông tin khóa bên trái, ảnh bìa bên phải (xếp dọc ở màn hẹp). Ảnh bìa khóa
          công khai, khách cũng thấy. */}
      <div className="full-bleed brand-surface -mt-8 py-8 sm:-mt-10 sm:py-10">
        <Link to="/danh-sach-khoa-hoc" className="btn btn-on-brand btn-sm">
          <span aria-hidden="true">← </span>Tất cả khóa học
        </Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_24rem] lg:items-center">
          <div>
            <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">{title}</h1>
            {!course && (
              <p className="mt-4 max-w-2xl text-lg text-on-brand-muted">
                Khóa học này đã ngừng bán; người còn quyền học vẫn học tiếp được.
              </p>
            )}
            {course?.description && <p className="mt-4 max-w-2xl text-lg text-on-brand-muted">{course.description}</p>}
            {course && (
              <ul aria-label="Thông tin khóa học" className="mt-5 flex flex-wrap gap-2.5 text-sm font-semibold">
                {[
                  course.category.name,
                  LEVEL_LABELS[course.level],
                  course.lessonCount > 0 ? `${course.lessonCount} bài` : 'Sắp có bài',
                  ...(course.totalHours > 0 ? [`${course.totalHours} giờ`] : []),
                ].map((fact) => (
                  <li key={fact} className="rounded-full bg-white/15 px-3 py-1">
                    {fact}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <CourseCover slug={courseSlug} coverImageUrl={course?.coverImageUrl} className="rounded-xl shadow-lift" priority />
        </div>
      </div>

      {/* Hai cột ở màn rộng: mục lục bài bên trái, tiến độ bên phải. Ở màn hẹp tiến độ lên trước danh sách. */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_19rem]">
        <div className="lg:col-start-2 lg:row-start-1">
          <div className="space-y-4 lg:sticky lg:top-24">
            {course && (
              <CoursePurchasePanel
                course={course}
                myCourses={myCourses.state}
                onRetry={myCourses.reload}
                onEnrolled={() => {
                  myCourses.reload()
                  progress.reload()
                }}
              />
            )}
            <CourseProgressPanel
              progress={progress.state}
              courseSlug={courseSlug}
              onChanged={progress.reload}
            />
          </div>
        </div>

        <div className="lg:col-start-1 lg:row-start-1">
          <h2 className="text-2xl font-bold tracking-tight">Nội dung khóa học</h2>
          {locked && lessons.length > 0 && <p className="mt-2 text-muted">Nội dung bài mở sau khi bạn mua khóa.</p>}
          {lessons.length === 0 ? (
            <p className="mt-4 text-muted">Khóa học này chưa có bài học nào.</p>
          ) : (
            groups.map((group, groupIndex) => {
              // Số thứ tự chạy liên tục qua các module.
              const offset = groups.slice(0, groupIndex).reduce((sum, g) => sum + g.lessons.length, 0)
              return (
                <section key={group.key} className="mt-4">
                  {group.title && <h3 className="text-lg font-bold tracking-tight">{group.title}</h3>}
                  <ol
                    aria-label={group.title ?? undefined}
                    className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-card"
                  >
                    {group.lessons.map((lesson, index) => (
                      <li key={lesson.id}>
                        <Link
                          to={`/bai/${encodeURIComponent(lesson.slug)}`}
                          className="group grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-4 px-4 py-4 hover:bg-sunken sm:px-5"
                        >
                          <span
                            aria-hidden="true"
                            className="grid size-9 place-items-center rounded-full bg-accent-soft text-sm font-semibold tabular-nums text-accent"
                          >
                            {offset + index + 1}
                          </span>
                          <span className="block">
                            <span className="font-semibold group-hover:text-accent">{lesson.title}</span>
                            {lesson.summary && <span className="mt-0.5 block text-sm text-muted">{lesson.summary}</span>}
                          </span>
                          {showCovers && <LessonThumb url={lesson.coverImageUrl} />}
                        </Link>
                      </li>
                    ))}
                  </ol>
                </section>
              )
            })
          )}
        </div>
      </div>

      {course && <RelatedCourses courses={courses} current={course} />}
    </>
  )
}
