import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { askAboutLesson, LESSON_SUGGESTIONS, setLessonContext } from '../assistantContext'
import { PRIMARY, SECONDARY } from '../buttons'
import { ApiError } from '../client'
import { getLessonActivity } from '../lessonActivities'
import LessonOutline from '../LessonOutline'
import LessonProgressControl from '../LessonProgressControl'
import LessonQuiz, { type QuizStatus } from '../LessonQuiz'
import LoadError from '../LoadError'
import { fetchLesson, fetchLessons, type Lesson } from '../learningApi'
import { lessonSections, QUIZ_SECTION, withoutLeadingTitle, withoutQuickCheck, type LessonSection } from '../lessonText'
import MarkdownContent from '../MarkdownContent'
import { readingMinutes } from '../readingTime'
import { useLoad } from '../useLoad'

const NAV_LINK =
  'group flex flex-col rounded-xl border border-line bg-surface px-4 py-3 shadow-card transition hover:border-accent'

// Đường dẫn (breadcrumb) là mẫu điều hướng riêng, không phải liên kết trong câu hay nút hành động, nên dùng cùng kiểu chữ
// với liên kết ở chân trang: màu phụ, đậm lên và gạch chân khi trỏ vào.
const CRUMB_LINK = 'hover:text-ink hover:underline'

function Breadcrumb({ lesson }: { lesson: Lesson }) {
  return (
    <nav aria-label="Đường dẫn" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link to="/" className={CRUMB_LINK}>
            Trang chủ
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li>
          <Link to={`/khoa-hoc/${encodeURIComponent(lesson.course.slug)}`} className={CRUMB_LINK}>
            {lesson.course.title}
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li className="min-w-0">
          <span aria-current="page" className="line-clamp-1 text-ink">
            {lesson.title}
          </span>
        </li>
      </ol>
    </nav>
  )
}

// Bài trước/sau cùng khóa. Bài cuối khóa không có "Bài sau" nên thay bằng đường về trang khóa, để người học không cụt đường.
function LessonPager({ lesson }: { lesson: Lesson }) {
  const { previous, next, course } = lesson
  return (
    <nav aria-label="Chuyển bài" className="mt-8 grid gap-3 sm:grid-cols-2">
      {previous ? (
        <Link to={`/bai/${encodeURIComponent(previous.slug)}`} className={NAV_LINK}>
          <span className="text-xs font-medium text-muted">
            <span aria-hidden="true">← </span>Bài trước
          </span>{' '}
          <span className="mt-1 font-semibold group-hover:text-accent">{previous.title}</span>
        </Link>
      ) : (
        <span aria-hidden="true" className="hidden sm:block" />
      )}
      {next ? (
        <Link to={`/bai/${encodeURIComponent(next.slug)}`} className={`${NAV_LINK} sm:col-start-2 sm:text-right`}>
          <span className="text-xs font-medium text-muted">
            Bài sau<span aria-hidden="true"> →</span>
          </span>{' '}
          <span className="mt-1 font-semibold group-hover:text-accent">{next.title}</span>
        </Link>
      ) : (
        <Link to={`/khoa-hoc/${encodeURIComponent(course.slug)}`} className={`${NAV_LINK} sm:col-start-2 sm:text-right`}>
          <span className="text-xs font-medium text-muted">Hết khóa</span>{' '}
          <span className="mt-1 font-semibold group-hover:text-accent">{`Về khóa ${course.title}`}</span>
        </Link>
      )}
    </nav>
  )
}

// Mục đang ở gần đỉnh màn hình (dưới thanh đầu trang dính): mục cuối cùng đã cuộn qua vạch này. Chỉ để làm nổi mục trong mục lục.
const ACTIVE_LINE_PX = 180
function useActiveSection(sections: LessonSection[]): string | undefined {
  const [activeId, setActiveId] = useState<string | undefined>(sections[0]?.id)
  const key = sections.map((section) => section.id).join('|')
  useEffect(() => {
    const ids = key === '' ? [] : key.split('|')
    let frame = 0
    function update() {
      frame = 0
      let current = ids[0]
      for (const id of ids) {
        const element = document.getElementById(id)
        if (element && element.getBoundingClientRect().top <= ACTIVE_LINE_PX) current = id
      }
      setActiveId(current)
    }
    function onScroll() {
      if (frame === 0) frame = window.requestAnimationFrame(update)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame !== 0) window.cancelAnimationFrame(frame)
    }
  }, [key])
  return activeId
}

function LessonArticle({ lesson }: { lesson: Lesson }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Câu hỏi tự kiểm tra tra theo slug; bài chưa có dữ liệu thì không có mục này và nút hoàn thành hoạt động như cũ.
  const activity = getLessonActivity(lesson.slug)
  // Bài có trắc nghiệm thì ẩn mục "Kiểm tra nhanh" của Markdown (khung trắc nghiệm nhận id muc-kiem-tra-nhanh thay thế).
  const withoutTitle = withoutLeadingTitle(lesson.contentMd, lesson.title)
  const body = activity ? withoutQuickCheck(withoutTitle) : withoutTitle
  const [quizStatus, setQuizStatus] = useState<QuizStatus>({ answered: 0, total: activity?.questions.length ?? 0 })
  const [correct, setCorrect] = useState(0)
  const [completions, setCompletions] = useState(0)
  const objectivesId = useId()
  const takeawaysId = useId()

  // Danh sách bài của khóa dùng cho cả mục lục và dòng "Bài x/y". Hàm async để lỗi nào cũng thành trạng thái lỗi của useLoad.
  const { state: lessonsState } = useLoad(async () => fetchLessons(lesson.course.slug), lesson.course.slug)
  const lessons = lessonsState.kind === 'ok' ? lessonsState.data : null
  const position = lessons ? lessons.findIndex((item) => item.slug === lesson.slug) + 1 : 0

  // Mục trong bài cho mục lục. Bài có trắc nghiệm: "Kiểm tra ngắn" trỏ tới khung trắc nghiệm thay cho "Kiểm tra nhanh" đã ẩn.
  const sections = useMemo(() => [...lessonSections(body), ...(activity ? [QUIZ_SECTION] : [])], [body, activity])
  const activeSectionId = useActiveSection(sections)

  // Cho khung chat biết đang đọc bài nào. Rời trang bài thì xóa, nên ngữ cảnh không dính sang trang khác.
  const assistantContext = useMemo(
    () => ({ slug: lesson.slug, title: lesson.title, suggestions: LESSON_SUGGESTIONS }),
    [lesson.slug, lesson.title],
  )
  useEffect(() => {
    setLessonContext(assistantContext)
    return () => setLessonContext(null)
  }, [assistantContext])

  // Chuyển sang bài khác trong cùng trang: đưa về đầu trang và đặt focus vào tên bài để người dùng bàn phím và trình đọc
  // màn hình biết nội dung đã đổi (nếu không, trang vẫn giữ vị trí cuộn của bài trước).
  useEffect(() => {
    window.scrollTo(0, 0)
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  // Liên kết tới một mục ("#muc-..."): nội dung tải sau nên trình duyệt không tự cuộn được. Phải đứng sau effect trên.
  // Theo cả key để bấm lại cùng một trích dẫn vẫn cuộn.
  const { hash, key } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash, key])

  return (
    // pb-20: cuối bài trên điện thoại chừa chỗ cho nút chat nổi để không che nút cuối trang.
    <div className="pb-20 sm:pb-0 lg:flex lg:items-start lg:justify-center lg:gap-10">
      <LessonOutline
        courseSlug={lesson.course.slug}
        currentSlug={lesson.slug}
        lessons={lessons}
        sections={sections}
        activeSectionId={activeSectionId}
        refreshKey={completions}
      />
      <article className="mx-auto w-full min-w-0 max-w-2xl lg:mx-0">
        <Breadcrumb lesson={lesson} />
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-4 text-3xl font-bold leading-tight tracking-tight focus:outline-none sm:text-4xl"
        >
          {lesson.title}
        </h1>
        <p data-testid="lesson-meta" className="mt-3 text-sm text-muted">
          {[
            position > 0 && lessons ? `Bài ${position}/${lessons.length}` : null,
            `Khoảng ${readingMinutes(body)} phút đọc`,
            activity ? `${activity.questions.length} câu hỏi` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {lesson.summary && (
          <p data-testid="lesson-summary" className="mt-4 text-xl leading-relaxed text-muted">
            {lesson.summary}
          </p>
        )}
        {lesson.coverImageUrl && (
          <img
            data-testid="lesson-cover"
            src={lesson.coverImageUrl}
            alt=""
            className="mt-6 max-h-80 w-full rounded-xl border border-line object-cover"
          />
        )}
        {activity && (
          <section aria-labelledby={objectivesId} className="mt-5 rounded-xl border border-line bg-sunken px-4 py-3">
            <h2 id={objectivesId} className="text-sm font-bold">
              Sau bài này bạn sẽ
            </h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm marker:text-accent">
              {activity.objectives.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
          </section>
        )}
        <div className="mt-6">
          <MarkdownContent source={body} />
        </div>
        {activity && (
          <LessonQuiz
            questions={activity.questions}
            onStatusChange={setQuizStatus}
            onScoreChange={setCorrect}
            onAsk={askAboutLesson}
          />
        )}
        {activity && (
          <section aria-labelledby={takeawaysId} className="mt-8 rounded-xl border border-line bg-surface p-4 shadow-card">
            <h2 id={takeawaysId} className="text-lg font-bold">
              Cần nhớ
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-accent">
              {activity.takeaways.map((takeaway) => (
                <li key={takeaway}>{takeaway}</li>
              ))}
            </ul>
          </section>
        )}
        {/* Bài chỉ tải được khi đã đăng nhập nên ở đây chắc chắn có tài khoản. key để sang bài khác thì gắn lại từ đầu. */}
        <div className={`${activity ? 'mt-8' : 'mt-12'} border-t border-line pt-6`}>
          <LessonProgressControl
            key={lesson.id}
            lessonId={lesson.id}
            gate={activity ? quizStatus : undefined}
            onCompleted={() => setCompletions((n) => n + 1)}
            doneExtra={
              <div className="mt-4 space-y-3">
                {/* Chỉ hiện kết quả khi người học vừa làm xong bài trắc nghiệm trong lần mở này: không bịa kết quả cũ. */}
                {activity && quizStatus.answered === quizStatus.total && quizStatus.total > 0 && (
                  <p className="text-sm">{`Kết quả tự kiểm tra: đúng ${correct}/${quizStatus.total}`}</p>
                )}
                <Link
                  to={lesson.next ? `/bai/${encodeURIComponent(lesson.next.slug)}` : `/khoa-hoc/${encodeURIComponent(lesson.course.slug)}`}
                  className={PRIMARY}
                >
                  {lesson.next ? `Học tiếp: ${lesson.next.title}` : `Về trang khóa ${lesson.course.title}`}
                </Link>
              </div>
            }
          />
        </div>
        <LessonPager lesson={lesson} />
      </article>
    </div>
  )
}

export default function LessonPage() {
  const { lessonSlug = '' } = useParams()
  const location = useLocation()
  const { state, reload } = useLoad(() => fetchLesson(lessonSlug), lessonSlug)

  if (state.kind === 'loading') {
    return <p className="text-muted">Đang tải bài học...</p>
  }

  if (state.kind === 'error') {
    const error = state.error
    if (error instanceof ApiError && error.status === 401) {
      return (
        <>
          <p className="text-lg">Bạn cần đăng nhập để đọc bài học này.</p>
          <Link
            to="/dang-nhap"
            state={{ from: location.pathname }}
            className="btn btn-primary mt-4"
          >
            Đăng nhập
          </Link>
        </>
      )
    }
    if (error instanceof ApiError && error.status === 404) {
      return (
        <>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">Không tìm thấy bài học</h1>
          <Link to="/" className={`${SECONDARY} mt-6`}>
            Về trang chủ
          </Link>
        </>
      )
    }
    return <LoadError message="Không tải được bài học." onRetry={reload} />
  }

  return <LessonArticle key={state.data.slug} lesson={state.data} />
}
