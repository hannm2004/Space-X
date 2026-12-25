import { Link, useParams } from 'react-router'
import { SECONDARY } from '../buttons'
import Breadcrumb from '../Breadcrumb'
import { fetchCatalog } from '../catalogApi'
import { ApiError } from '../client'
import CourseCover from '../CourseCover'
import { formatVnd, LEVEL_LABELS } from '../courseLabels'
import CoursePurchasePanel from '../CoursePurchasePanel'
import CourseProgressPanel from '../CourseProgressPanel'
import LessonThumb from '../LessonThumb'
import LoadError from '../LoadError'
import RelatedCourses from '../RelatedCourses'
import { fetchLessons, type LessonSummary } from '../learningApi'
import { fetchModules, type CourseModule } from '../moduleApi'
import Tabs from '../Tabs'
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

  const facts = course
    ? [
        LEVEL_LABELS[course.level],
        course.lessonCount > 0 ? `${course.lessonCount} bài` : 'Sắp có bài',
        ...(course.totalHours > 0 ? [`${course.totalHours} giờ`] : []),
      ]
    : []

  return (
    <>
      <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Tất cả khóa học', to: '/danh-sach-khoa-hoc' }, { label: title }]} />

      {/* Màn rộng: dải tối nằm sau hàng đầu của lưới; thẻ giá và tiến độ nằm cột phải, bắt đầu trong dải và chảy xuống dưới nó.
          Màn hẹp: dải tối chỉ ôm phần tên khóa, thẻ nằm ngay dưới. */}
      <div className="lg:grid lg:grid-cols-[1fr_22rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
        <div aria-hidden="true" className="full-bleed brand-surface hidden lg:col-span-2 lg:col-start-1 lg:row-start-1 lg:block" />
        <header className="full-bleed brand-surface py-8 sm:py-10 lg:relative lg:col-start-1 lg:row-start-1 lg:mx-0 lg:bg-transparent lg:px-0">
          {course && (
            <p className="inline-flex rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">{course.category.name}</p>
          )}
          <h1 className="mt-3 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
          {!course && (
            <p className="mt-4 max-w-2xl text-lg text-on-brand-muted">
              Khóa học này đã ngừng bán; người còn quyền học vẫn học tiếp được.
            </p>
          )}
          {course?.description && <p className="mt-3 max-w-2xl text-lg text-on-brand-muted">{course.description}</p>}
          {course && (
            <ul aria-label="Thông tin khóa học" className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
              <li className="sr-only">{course.category.name}</li>
              {facts.map((fact) => (
                <li key={fact} className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-2 rounded-full bg-orange" />
                  {fact}
                </li>
              ))}
            </ul>
          )}
        </header>

        <aside aria-label="Mua hoặc học khóa này" className="mt-6 lg:relative lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-8">
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-lift">
              {/* Ảnh bìa khóa công khai, khách cũng thấy. */}
              <CourseCover slug={courseSlug} coverImageUrl={course?.coverImageUrl} priority />
            </div>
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
            <CourseProgressPanel progress={progress.state} courseSlug={courseSlug} onChanged={progress.reload} />
          </div>
        </aside>

        <div className="mt-8 lg:col-start-1 lg:row-start-2">
          <Tabs
            tabs={[
              {
                id: 'de-cuong',
                label: 'Đề cương',
                panel: (
                  <div className="rounded-2xl bg-sunken p-4 sm:p-5">
                    <h2 className="sr-only">Nội dung khóa học</h2>
                    {locked && lessons.length > 0 && <p className="mb-3 text-muted">Nội dung bài mở sau khi bạn mua khóa.</p>}
                    {lessons.length === 0 ? (
                      <p className="text-muted">Khóa học này chưa có bài học nào.</p>
                    ) : (
                      groups.map((group, groupIndex) => {
                        // Số thứ tự chạy liên tục qua các module.
                        const offset = groups.slice(0, groupIndex).reduce((sum, g) => sum + g.lessons.length, 0)
                        return (
                          <section key={group.key} className={groupIndex === 0 ? '' : 'mt-4'}>
                            {group.title && (
                              <div className="flex items-baseline justify-between gap-3">
                                <h3 className="text-base font-bold tracking-tight">{group.title}</h3>
                                <span className="text-sm text-muted">{group.lessons.length} bài</span>
                              </div>
                            )}
                            <ol
                              aria-label={group.title ?? undefined}
                              className={`${group.title ? 'mt-2' : ''} divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface`}
                            >
                              {group.lessons.map((lesson, index) => (
                                <li key={lesson.id}>
                                  <Link
                                    to={`/bai/${encodeURIComponent(lesson.slug)}`}
                                    className="group grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-4 px-4 py-3.5 hover:bg-sunken sm:px-5"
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
                ),
              },
              {
                id: 'tong-quan',
                label: 'Tổng quan',
                panel: (
                  <div className="rounded-2xl bg-sunken p-5 sm:p-6">
                    <h2 className="sr-only">Tổng quan khóa học</h2>
                    <p className="text-muted">{course?.description ?? 'Khóa học chưa có mô tả.'}</p>
                    {course && (
                      <dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                        {[
                          ['Lĩnh vực', course.category.name],
                          ['Trình độ', LEVEL_LABELS[course.level]],
                          ['Số bài', course.lessonCount > 0 ? `${course.lessonCount} bài` : 'Sắp có bài'],
                          ['Thời lượng', course.totalHours > 0 ? `${course.totalHours} giờ` : 'Đang cập nhật'],
                          ['Hình thức', course.accessType === 'FREE' ? 'Miễn phí' : 'Trả phí'],
                          ...(course.accessType === 'PAID' && course.tuitionVnd > 0 ? [['Học phí', formatVnd(course.tuitionVnd)]] : []),
                        ].map(([term, value]) => (
                          <div key={term} className="flex justify-between gap-4 border-b border-line pb-2">
                            <dt className="text-muted">{term}</dt>
                            <dd className="font-semibold">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>

      {course && <RelatedCourses courses={courses} current={course} />}
    </>
  )
}
