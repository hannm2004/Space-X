import { useId } from 'react'
import type { CatalogCourse } from './catalogApi'
import CourseCard from './CourseCard'

const MAX = 4

// Gợi ý khóa khác ở cuối trang khóa: cùng lĩnh vực đứng trước, rồi cùng loại (miễn phí hay trả phí), còn lại giữ
// thứ tự của danh mục.
export default function RelatedCourses({ courses, current }: { courses: CatalogCourse[]; current: CatalogCourse }) {
  const headingId = useId()
  const rank = (course: CatalogCourse) =>
    (course.category.id === current.category.id ? 0 : 2) + (course.accessType === current.accessType ? 0 : 1)
  const related = courses
    .filter((course) => course.id !== current.id)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX)
  if (related.length === 0) return null

  return (
    <section aria-labelledby={headingId} className="mt-16">
      <h2 id={headingId} className="text-2xl font-bold tracking-tight">
        Khóa học khác
      </h2>
      <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {related.map((course) => (
          <CourseCard key={course.id} course={course} heading="h3" />
        ))}
      </ul>
    </section>
  )
}
