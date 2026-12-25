import type { ComponentType } from 'react'
import { headingId } from './headingId'
import {
  AlertIcon, BookIcon, CartIcon, ChatIcon, ClockIcon, HelpIcon, InfoIcon, MailIcon, PhoneIcon, PinIcon, QrIcon, RefundIcon,
} from './icons'
import MarkdownContent from './MarkdownContent'
import type { Section } from './splitPage'

// Nội dung trang thông tin vẫn là Markdown của máy chủ (chatbot đọc cùng file đó). Ở đây chỉ đổi cách trình bày.

// Dòng "- Nhãn: giá trị" hoặc "- **Nhãn:** giá trị". Khối nào mọi dòng đều như vậy thì hiện thành ô thông tin.
const FACT = /^- (?:\*\*([^*]+):\*\*|([^:*[\]]{1,30}):)\s+(.+)$/

function facts(block: string) {
  const matches = block.split('\n').map((line) => FACT.exec(line.trim()))
  if (matches.some((match) => match === null)) return null
  return matches.map((match) => ({ label: match![1] ?? match![2], value: match![3] }))
}

const SECTION_ICONS: [RegExp, ComponentType][] = [
  [/câu hỏi/i, HelpIcon],
  [/lưu ý/i, AlertIcon],
  [/hoàn tiền/i, RefundIcon],
  [/hết hạn|giờ/i, ClockIcon],
  [/chuyển khoản/i, QrIcon],
  [/đặt mua/i, CartIcon],
  [/miễn phí/i, BookIcon],
  [/địa chỉ/i, PinIcon],
  [/góp ý/i, ChatIcon],
]

const FACT_ICONS: Record<string, ComponentType> = {
  'Địa chỉ': PinIcon,
  'Điện thoại': PhoneIcon,
  Email: MailIcon,
  'Khóa miễn phí': BookIcon,
  'Khóa trả phí': CartIcon,
}

// Phần sau dấu hai chấm viết thường trong file; đứng riêng trong ô thì viết hoa chữ đầu. Địa chỉ email giữ nguyên.
const capitalize = (text: string) => (/^\S*@/.test(text) ? text : text.charAt(0).toLocaleUpperCase('vi') + text.slice(1))

function Accordion({ items }: { items: { label: string; value: string }[] }) {
  return (
    <div className="mt-5 space-y-3">
      {items.map(({ label, value }) => (
        <details key={label} className="group rounded-lg border border-line bg-sunken px-4 py-3 open:border-accent">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
            {label}
            <span aria-hidden="true" className="text-xl leading-none text-accent transition group-open:rotate-45">
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14 M5 12h14" />
              </svg>
            </span>
          </summary>
          <MarkdownContent source={capitalize(value)} />
        </details>
      ))}
    </div>
  )
}

function Tiles({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="mt-5 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
      {items.map(({ label, value }) => {
        const FactIcon = FACT_ICONS[label] ?? InfoIcon
        return (
          <div key={label} className="rounded-lg border border-line bg-sunken p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold text-accent">
              <FactIcon />
              {label}
            </dt>
            <dd className="mt-1.5 break-words [&>p]:mt-0">
              <MarkdownContent source={capitalize(value)} />
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export default function SiteSection({ title, body }: Section) {
  const id = headingId(title)
  const SectionIcon = SECTION_ICONS.find(([pattern]) => pattern.test(title))?.[1] ?? InfoIcon
  const warning = /lưu ý/i.test(title)
  const question = /câu hỏi/i.test(title)
  return (
    <section
      aria-labelledby={id}
      className={`rounded-xl border bg-surface p-5 shadow-card sm:p-7 ${warning ? 'border-warn' : 'border-line'}`}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`grid size-11 shrink-0 place-items-center rounded-xl ${warning ? 'bg-sunken text-warn' : 'bg-accent-soft text-accent'}`}
        >
          <SectionIcon />
        </span>
        <h2 id={id} className="scroll-mt-40 text-xl font-bold tracking-tight">
          {title}
        </h2>
      </div>
      <div className="doc-body">
        {body.split(/\n\s*\n/).map((block, index) => {
          const items = facts(block)
          if (!items) return <MarkdownContent key={index} source={block} />
          return question ? <Accordion key={index} items={items} /> : <Tiles key={index} items={items} />
        })}
      </div>
    </section>
  )
}
