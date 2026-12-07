import { useState, type FormEvent } from 'react'
import { fetchAdminCourses } from '../adminApi'
import {
  createAdminModule,
  deleteAdminModule,
  fetchAdminModules,
  updateAdminModule,
  type AdminModule,
  type ModuleInput,
} from '../adminCatalogApi'
import AdminGate from '../AdminGate'
import { CARD, DANGER, SECONDARY, SUCCESS_BOX } from '../adminUi'
import { errorMessages } from '../formErrors'
import { ErrorAlert, SubmitButton, TextField } from '../FormParts'
import LoadError from '../LoadError'
import { useLoad } from '../useLoad'

type ModuleFormProps = {
  label: string
  idPrefix: string
  initial: { title: string; contentMd: string; sortOrder: string }
  submitLabel: string
  clearOnSuccess?: boolean
  onSubmit: (input: ModuleInput) => Promise<void>
  onCancel?: () => void
}

function ModuleForm({ label, idPrefix, initial, submitLabel, clearOnSuccess, onSubmit, onCancel }: ModuleFormProps) {
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  function set(field: keyof typeof initial) {
    return (value: string) => setValues((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const title = values.title.trim()
    const sortOrder = values.sortOrder.trim()
    const errors: string[] = []
    if (title === '') errors.push('Hãy nhập tên module.')
    if (!/^\d{1,6}$/.test(sortOrder)) errors.push('Thứ tự phải là số nguyên không âm.')
    if (errors.length > 0) {
      setMessages(errors)
      return
    }
    setBusy(true)
    setMessages([])
    try {
      await onSubmit({ title, contentMd: values.contentMd, sortOrder: Number(sortOrder) })
      if (clearOnSuccess) setValues(initial)
    } catch (error) {
      setMessages(errorMessages(error, 'Không lưu được module. Hãy thử lại.'))
    }
    setBusy(false)
  }

  return (
    <form aria-label={label} onSubmit={handleSubmit} noValidate className="space-y-3">
      <TextField id={`${idPrefix}-title`} label="Tên module" value={values.title} onChange={set('title')} />
      <div>
        <label htmlFor={`${idPrefix}-content`} className="block text-sm font-semibold">
          Mô tả
        </label>
        <textarea
          id={`${idPrefix}-content`}
          rows={3}
          value={values.contentMd}
          onChange={(event) => set('contentMd')(event.target.value)}
          className="field mt-1"
        />
      </div>
      <TextField id={`${idPrefix}-sort`} label="Thứ tự" value={values.sortOrder} onChange={set('sortOrder')} />
      <ErrorAlert messages={messages} />
      <div className="flex gap-3">
        <SubmitButton pending={busy} label={submitLabel} pendingLabel="Đang lưu..." />
        {onCancel && (
          <button type="button" disabled={busy} onClick={onCancel} className={SECONDARY}>
            Hủy
          </button>
        )}
      </div>
    </form>
  )
}

function ModuleRow({ module, onChanged }: { module: AdminModule; onChanged: (message: string) => void }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  async function handleDelete() {
    if (busy) return
    setBusy(true)
    setMessages([])
    try {
      await deleteAdminModule(module.id)
      onChanged('Đã xóa module.')
    } catch (error) {
      setMessages(errorMessages(error, 'Không xóa được module. Hãy thử lại.'))
    }
    setBusy(false)
  }

  if (mode === 'edit') {
    return (
      <li className={CARD}>
        <ModuleForm
          label={`Sửa module ${module.title}`}
          idPrefix={`module-${module.id}`}
          initial={{ title: module.title, contentMd: module.contentMd, sortOrder: String(module.sortOrder) }}
          submitLabel="Lưu"
          onSubmit={async (input) => {
            await updateAdminModule(module.id, input)
            onChanged('Đã lưu module.')
          }}
          onCancel={() => setMode('view')}
        />
      </li>
    )
  }

  return (
    <li className={CARD}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{module.title}</p>
          <p className="text-sm text-muted">{`Thứ tự ${module.sortOrder}`}</p>
        </div>
        <button
          type="button"
          aria-label={`Sửa module ${module.title}`}
          onClick={() => setMode('edit')}
          className={SECONDARY}
        >
          Sửa
        </button>
        <button
          type="button"
          aria-label={`Xóa module ${module.title}`}
          onClick={() => setMode('delete')}
          className={DANGER}
        >
          Xóa
        </button>
      </div>
      {mode === 'delete' && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm">Xóa module này? Các bài trong module vẫn được giữ, chỉ không còn thuộc module nào.</p>
          <button type="button" disabled={busy} onClick={handleDelete} className={DANGER}>
            Xác nhận xóa
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode('view')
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

function CourseModules({ courseId }: { courseId: number }) {
  // Mỗi lần lưu xong thì tải lại; version đổi để các dòng dựng lại với dữ liệu mới.
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const { state, reload } = useLoad(() => fetchAdminModules(courseId), `${courseId}-${version}`)

  function changed(message: string) {
    setNotice(message)
    setVersion((current) => current + 1)
  }

  return (
    <>
      {notice && (
        <p role="status" className={SUCCESS_BOX}>
          {notice}
        </p>
      )}
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-label="Danh sách module">
          {state.kind === 'loading' && <p className="text-muted">Đang tải...</p>}
          {state.kind === 'error' && <LoadError message="Không tải được danh sách module." onRetry={reload} />}
          {state.kind === 'ok' && state.data.length === 0 && (
            <p className="text-muted">Khóa này chưa có module: các bài hiển thị thành một danh sách phẳng.</p>
          )}
          {state.kind === 'ok' && state.data.length > 0 && (
            <ul className="space-y-3">
              {state.data.map((module) => (
                <ModuleRow key={`${module.id}-${version}`} module={module} onChanged={changed} />
              ))}
            </ul>
          )}
        </section>
        <section className={CARD}>
          <h2 className="mb-3 text-lg font-semibold">Module mới</h2>
          <ModuleForm
            label="Thêm module"
            idPrefix="module-new"
            initial={{ title: '', contentMd: '', sortOrder: '0' }}
            submitLabel="Thêm module"
            clearOnSuccess
            onSubmit={async (input) => {
              await createAdminModule(courseId, input)
              changed('Đã thêm module.')
            }}
          />
        </section>
      </div>
    </>
  )
}

function ModulesContent() {
  const { state, reload } = useLoad(fetchAdminCourses, 'courses')
  const [courseId, setCourseId] = useState<number | null>(null)

  if (state.kind === 'loading') return <p className="mt-6 text-muted">Đang tải...</p>
  if (state.kind === 'error') return <LoadError message="Không tải được danh sách khóa học." onRetry={reload} />

  return (
    <>
      <div className="mt-6 max-w-md">
        <label htmlFor="module-course" className="block text-sm font-semibold">
          Khóa học
        </label>
        <select
          id="module-course"
          value={courseId ?? ''}
          onChange={(event) => setCourseId(event.target.value === '' ? null : Number(event.target.value))}
          className="field mt-1"
        >
          <option value="">Chọn khóa học</option>
          {state.data.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
      </div>
      {courseId !== null && <CourseModules key={courseId} courseId={courseId} />}
    </>
  )
}

export default function AdminModulesPage() {
  return (
    <AdminGate>
      <h1 className="text-4xl font-bold leading-tight tracking-tight">Module bài học</h1>
      <p className="mt-2 text-muted">
        Gom các bài của một khóa thành chương. Khóa không có module thì bài hiển thị phẳng. Gán bài vào module ở trang sửa
        bài.
      </p>
      <ModulesContent />
    </AdminGate>
  )
}
