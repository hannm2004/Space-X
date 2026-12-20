import { useState, type ReactNode } from 'react'
import { SECONDARY } from './buttons'

const BUTTON_LABELS = { idle: 'Sao chép', done: 'Đã chép', failed: 'Không chép được' }

// Khối mã trong bài: thanh tên ngôn ngữ và nút sao chép, để người học dán vào máy mà chạy thử.
export default function CodeBlock({ language, code, children }: { language: string; code: string; children: ReactNode }) {
  const [status, setStatus] = useState<keyof typeof BUTTON_LABELS>('idle')

  async function copy() {
    try {
      // Trang không chạy HTTPS hoặc người dùng chặn quyền thì clipboard không có hoặc từ chối.
      await navigator.clipboard.writeText(code)
      setStatus('done')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-line shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-1.5">
        <span className="font-mono text-xs font-semibold uppercase text-muted">{language || 'mã'}</span>
        <button type="button" onClick={copy} className={SECONDARY}>
          {BUTTON_LABELS[status]}
        </button>
      </div>
      <pre className="overflow-x-auto bg-sunken p-4 text-sm [&>code]:border-0 [&>code]:bg-transparent [&>code]:p-0">
        {children}
      </pre>
    </div>
  )
}
