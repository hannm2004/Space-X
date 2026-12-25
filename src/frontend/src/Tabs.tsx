import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

export type TabItem = { id: string; label: string; panel: ReactNode }

// Hai tab (hoặc nhiều hơn) theo mẫu WAI-ARIA: mũi tên trái/phải, Home, End đổi tab; chỉ tab đang chọn nằm trong thứ tự Tab.
// Tab đầu tiên mở sẵn.
export default function Tabs({ tabs }: { tabs: TabItem[] }) {
  const base = useId()
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = tabs.length - 1
    const next =
      event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : null
    if (next === null) return
    event.preventDefault()
    setActive(next)
    refs.current[next]?.focus()
  }

  return (
    <div>
      <div role="tablist" aria-label="Nội dung trang khóa học" className="flex overflow-hidden rounded-t-2xl border border-b-0 border-line bg-surface">
        {tabs.map((tab, index) => {
          const selected = index === active
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(index)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`flex-1 px-4 py-3 text-center font-semibold transition ${selected ? 'bg-sunken text-accent' : 'text-ink hover:bg-sunken'}`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${base}-panel-${tab.id}`}
          aria-labelledby={`${base}-tab-${tab.id}`}
          hidden={index !== active}
          className="rounded-b-2xl border border-t-0 border-line bg-surface p-3 sm:p-4"
        >
          {/* Chỉ tab đang chọn có nội dung trong trang: tab kia không bị đọc, tìm hay đếm trùng. */}
          {index === active && tab.panel}
        </div>
      ))}
    </div>
  )
}
