import { useState, type FormEvent } from 'react'
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  updateCategory,
  type AdminCategory,
  type CategoryInput,
} from '../adminCatalogApi'
import AdminGate from '../AdminGate'
import { CARD, DANGER, SECONDARY, SUCCESS_BOX } from '../adminUi'
import { errorMessages } from '../formErrors'
import { ErrorAlert, SubmitButton, TextField } from '../FormParts'
import LoadError from '../LoadError'
import { useLoad } from '../useLoad'

type CategoryFormProps = {
  label: string
  idPrefix: string
  initial: { name: string; slug: string; sortOrder: string }
  submitLabel: string
  clearOnSuccess?: boolean
  onSubmit: (input: CategoryInput) => Promise<void>
  onCancel?: () => void
}

function CategoryForm({ label, idPrefix, initial, submitLabel, clearOnSuccess, onSubmit, onCancel }: CategoryFormProps) {
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  function set(field: keyof typeof initial) {
    return (value: string) => setValues((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const name = values.name.trim()
    const slug = values.slug.trim()
    const sortOrder = values.sortOrder.trim()
    const errors: string[] = []
    if (name === '' || slug === '') errors.push('Hãy nhập tên nhóm và slug.')
    if (!/^\d{1,6}$/.test(sortOrder)) errors.push('Thứ tự phải là số nguyên không âm.')
    if (errors.length > 0) {
      setMessages(errors)
      return
    }
    setBusy(true)
    setMessages([])
    try {
      await onSubmit({ name, slug, sortOrder: Number(sortOrder) })
      if (clearOnSuccess) setValues(initial)
    } catch (error) {
      setMessages(errorMessages(error, 'Không lưu được nhóm. Hãy thử lại.'))
    }
    setBusy(false)
  }

  return (
    <form aria-label={label} onSubmit={handleSubmit} noValidate className="space-y-3">
      <TextField id={`${idPrefix}-name`} label="Tên nhóm" value={values.name} onChange={set('name')} />
      <TextField
        id={`${idPrefix}-slug`}
        label="Slug"
        value={values.slug}
        onChange={set('slug')}
        hint="Chữ thường không dấu, số và dấu gạch ngang, ví dụ lap-trinh."
      />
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

function CategoryRow({ category, onChanged }: { category: AdminCategory; onChanged: (message: string) => void }) {
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const [busy, setBusy] = useState(false)
  const [messages, setMessages] = useState<string[]>([])

  async function handleDelete() {
    if (busy) return
    setBusy(true)
    setMessages([])
    try {
      await deleteCategory(category.id)
      onChanged('Đã xóa nhóm.')
    } catch (error) {
      setMessages(errorMessages(error, 'Không xóa được nhóm. Hãy thử lại.'))
    }
    setBusy(false)
  }

  if (mode === 'edit') {
    return (
      <li className={CARD}>
        <CategoryForm
          label={`Sửa nhóm ${category.name}`}
          idPrefix={`category-${category.id}`}
          initial={{ name: category.name, slug: category.slug, sortOrder: String(category.sortOrder) }}
          submitLabel="Lưu"
          onSubmit={async (input) => {
            await updateCategory(category.id, input)
            onChanged('Đã lưu nhóm.')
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
          <p className="font-semibold">{category.name}</p>
          <p className="break-all text-sm text-muted">{`${category.slug} · Thứ tự ${category.sortOrder}`}</p>
        </div>
        <span className="rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium tabular-nums">
          {`${category.courseCount} khóa`}
        </span>
        <button
          type="button"
          aria-label={`Sửa nhóm ${category.name}`}
          onClick={() => setMode('edit')}
          className={SECONDARY}
        >
          Sửa
        </button>
        {category.courseCount === 0 && mode === 'view' && (
          <button
            type="button"
            aria-label={`Xóa nhóm ${category.name}`}
            onClick={() => setMode('delete')}
            className={DANGER}
          >
            Xóa
          </button>
        )}
      </div>
      {mode === 'delete' && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm">Xóa nhóm này? Không hoàn tác được.</p>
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

function CategoriesContent() {
  // Mỗi lần lưu xong thì tải lại; version đổi để các dòng dựng lại với dữ liệu mới.
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const { state, reload } = useLoad(fetchAdminCategories, String(version))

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
        <section aria-label="Danh sách nhóm">
          {state.kind === 'loading' && <p className="text-muted">Đang tải...</p>}
          {state.kind === 'error' && <LoadError message="Không tải được danh sách nhóm." onRetry={reload} />}
          {state.kind === 'ok' && (
            <ul className="space-y-3">
              {state.data.map((category) => (
                <CategoryRow key={`${category.id}-${version}`} category={category} onChanged={changed} />
              ))}
            </ul>
          )}
        </section>
        <section className={CARD}>
          <h2 className="mb-3 text-lg font-semibold">Nhóm mới</h2>
          <CategoryForm
            label="Thêm nhóm"
            idPrefix="category-new"
            initial={{ name: '', slug: '', sortOrder: '0' }}
            submitLabel="Thêm nhóm"
            clearOnSuccess
            onSubmit={async (input) => {
              await createCategory(input)
              changed('Đã thêm nhóm.')
            }}
          />
        </section>
      </div>
    </>
  )
}

export default function AdminCategoriesPage() {
  return (
    <AdminGate>
      <h1 className="text-4xl font-bold leading-tight tracking-tight">Nhóm khóa học</h1>
      <p className="mt-2 text-muted">Các lĩnh vực hiện ở menu và bộ lọc. Nhóm còn khóa thì không xóa được.</p>
      <CategoriesContent />
    </AdminGate>
  )
}
