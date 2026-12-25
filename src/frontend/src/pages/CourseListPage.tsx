import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { fetchCatalog, type CatalogQuery, type Category } from '../catalogApi'
import { SECONDARY } from '../buttons'
import Breadcrumb from '../Breadcrumb'
import CourseCard from '../CourseCard'
import { LEVEL_LABELS } from '../courseLabels'
import LoadError from '../LoadError'
import { useActiveCategories } from '../useActiveCategories'
import { useLoad } from '../useLoad'
import { useMyProgress } from '../useMyProgress'

const PATH = '/danh-sach-khoa-hoc'

type Option = [value: string, label: string]

// Tên tham số trên địa chỉ trang (tiếng Việt) và trường tương ứng của API.
const FIELDS = [
  { param: 'nhom', key: 'category' },
  { param: 'trinh-do', key: 'level' },
  { param: 'thoi-luong', key: 'duration' },
  { param: 'hoc-phi', key: 'price' },
  { param: 'sap-xep', key: 'sort' },
] as const

// Mốc lọc do giao diện đặt, API nhận khoảng bất kỳ. Khóa chưa nhập số giờ hoặc học phí (0) không thuộc mốc nào.
const LEVELS: Option[] = Object.entries(LEVEL_LABELS)
const DURATIONS: Option[] = [
  ['1-30', 'Đến 30 giờ'],
  ['31-60', '31 đến 60 giờ'],
  ['61-', 'Trên 60 giờ'],
]
const PRICES: Option[] = [
  ['mien-phi', 'Miễn phí'],
  ['1-999999', 'Dưới 1 triệu đồng'],
  ['1000000-3000000', '1 đến 3 triệu đồng'],
  ['3000001-', 'Trên 3 triệu đồng'],
]
const SORTS: Option[] = [
  ['price_asc', 'Học phí thấp đến cao'],
  ['price_desc', 'Học phí cao đến thấp'],
]

// Tham số lạ trong địa chỉ coi như không có, không gửi lên máy chủ. Slug nhóm chỉ kiểm dạng: nhóm lạ ra danh sách rỗng.
function parseQuery(params: URLSearchParams): CatalogQuery {
  const query: Record<string, string> = {}
  const allowed: Record<string, Option[]> = { level: LEVELS, duration: DURATIONS, price: PRICES, sort: SORTS }
  for (const { param, key } of FIELDS) {
    const value = params.get(param)
    if (value === null) continue
    const valid =
      key === 'category' ? /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value) : allowed[key].some(([option]) => option === value)
    if (valid) query[key] = value
  }
  return query as CatalogQuery
}

function hrefFor(query: CatalogQuery): string {
  const params = new URLSearchParams()
  for (const { param, key } of FIELDS) {
    const value = query[key]
    if (value) params.set(param, value)
  }
  const search = params.toString()
  return search === '' ? PATH : `${PATH}?${search}`
}

type FilterGroupProps = {
  name: string
  legend: string
  empty: string
  value: string
  options: Option[]
  onChange: (value: string) => void
}

// Một nhóm lọc dạng nút chọn (radio): "Tất cả" (giá trị rỗng) đứng đầu, chọn thì ghi ngay vào địa chỉ trang.
function FilterGroup({ name, legend, empty, value, options, onChange }: FilterGroupProps) {
  return (
    <fieldset className="border-t border-line pt-4 first:border-t-0 first:pt-0">
      <legend className="mb-2 text-sm font-bold uppercase tracking-wide">{legend}</legend>
      <ul className="space-y-1.5">
        {[['', empty] as Option, ...options].map(([optionValue, optionLabel]) => (
          <li key={optionValue}>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 hover:bg-sunken">
              <input
                type="radio"
                name={name}
                value={optionValue}
                checked={value === optionValue}
                onChange={() => onChange(optionValue)}
                className="size-4 accent-accent"
              />
              <span>{optionLabel}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  )
}

function Filters({ query, categories }: { query: CatalogQuery; categories: Category[] }) {
  const navigate = useNavigate()
  const change = (key: keyof CatalogQuery) => (value: string) =>
    navigate(hrefFor({ ...query, [key]: value === '' ? undefined : value }))

  return (
    <form aria-label="Bộ lọc khóa học" onSubmit={(event) => event.preventDefault()} className="space-y-4">
      <FilterGroup
        name="category"
        legend="Chương trình"
        empty="Tất cả chương trình"
        value={query.category ?? ''}
        options={categories.map((category) => [category.slug, category.name])}
        onChange={change('category')}
      />
      <FilterGroup name="level" legend="Trình độ" empty="Tất cả trình độ" value={query.level ?? ''} options={LEVELS} onChange={change('level')} />
      <FilterGroup
        name="duration"
        legend="Thời lượng"
        empty="Mọi thời lượng"
        value={query.duration ?? ''}
        options={DURATIONS}
        onChange={change('duration')}
      />
      <FilterGroup name="price" legend="Học phí" empty="Mọi mức học phí" value={query.price ?? ''} options={PRICES} onChange={change('price')} />
      <FilterGroup name="sort" legend="Sắp xếp" empty="Mặc định" value={query.sort ?? ''} options={SORTS} onChange={change('sort')} />
    </form>
  )
}

function Results({ query }: { query: CatalogQuery }) {
  const { state, reload } = useLoad(() => fetchCatalog(query), hrefFor(query))
  const progress = useMyProgress()
  // Tiến độ chỉ là phần phụ: chưa đăng nhập, đang tải hoặc lỗi thì thẻ khóa hiện như thường.
  const mine = progress.state.kind === 'ok' ? (progress.state.data ?? []) : []

  if (state.kind === 'loading') return <p className="mt-4 text-muted">Đang tải danh sách khóa học...</p>
  if (state.kind === 'error') return <LoadError message="Không tải được danh sách khóa học." onRetry={reload} />
  if (state.data.length === 0) return <p className="mt-6 text-lg">Không có khóa học phù hợp.</p>
  return (
    <>
      <p role="status" className="mt-6 text-muted">{`${state.data.length} khóa học`}</p>
      <ul className="mt-4 grid gap-6 sm:grid-cols-2">
        {state.data.map((course) => (
          <CourseCard
            key={course.id}
            course={course}
            heading="h2"
            mine={mine.find((p) => p.courseSlug === course.slug)}
          />
        ))}
      </ul>
    </>
  )
}

export default function CourseListPage() {
  const [params] = useSearchParams()
  const query = parseQuery(params)
  // Danh sách nhóm chỉ để đổ nút chọn; tải lỗi thì vẫn xem và lọc theo các tiêu chí khác được.
  const categoryList = useActiveCategories(query.category)
  const active = Object.keys(query).length
  const [open, setOpen] = useState(false)

  return (
    <>
      <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Khóa học' }]} />
      <h1 className="mt-8 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Danh sách khóa học</h1>
      <p className="mt-2 max-w-2xl text-muted">Chọn chương trình, trình độ, thời lượng và mức học phí phù hợp.</p>
      {/* Màn rộng: bộ lọc là cột bên phải. Màn hẹp: nút "Bộ lọc" nằm ngay trên danh sách, bấm để mở hoặc gập. */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_17rem] lg:items-start lg:gap-8">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="bo-loc"
          onClick={() => setOpen((value) => !value)}
          className="btn btn-secondary lg:hidden"
        >
          {active > 0 ? `Bộ lọc (${active} đang bật)` : 'Bộ lọc'}
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
        <aside
          id="bo-loc"
          className={`rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:block ${open ? '' : 'hidden'}`}
        >
          <Filters query={query} categories={categoryList} />
          {active > 0 && (
            <p className="mt-4">
              <Link to={PATH} className={SECONDARY}>
                Xóa bộ lọc
              </Link>
            </p>
          )}
        </aside>
        <div className="lg:col-start-1 lg:row-start-1">
          <Results query={query} />
        </div>
      </div>
    </>
  )
}
