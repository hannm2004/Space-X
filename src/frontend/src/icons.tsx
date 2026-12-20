import type { ReactNode } from 'react'

// Biểu tượng nét 24x24 dùng ở nhiều nơi; chỉ trang trí, nút hoặc liên kết chứa chúng phải có tên bằng chữ.
function Icon({ children, className = 'size-5' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export function CartIcon() {
  return (
    <Icon>
      <path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.4L21 8H6" />
      <circle cx="10" cy="20" r="1.3" />
      <circle cx="17" cy="20" r="1.3" />
    </Icon>
  )
}

export function HomeIcon() {
  return (
    <Icon>
      <path d="M3 11l9-8 9 8 M5 10v10h5v-6h4v6h5V10" />
    </Icon>
  )
}

export function SendIcon() {
  return (
    <Icon>
      <path d="M4 12l16-8-5 16-3.5-6.5z M11.5 13.5L20 4" />
    </Icon>
  )
}

export function TrashIcon() {
  return (
    <Icon>
      <path d="M4 7h16 M9 7V4h6v3 M6.5 7l1 13h9l1-13 M10 11v5 M14 11v5" />
    </Icon>
  )
}

export function MenuIcon() {
  return (
    <Icon>
      <path d="M4 7h16 M4 12h16 M4 17h16" />
    </Icon>
  )
}

export function CloseIcon() {
  return (
    <Icon>
      <path d="M6 6l12 12 M18 6L6 18" />
    </Icon>
  )
}

// Mặt trợ lý (tự vẽ).
export function BotAvatar({ className = 'size-9' }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className={className}>
      <circle cx="24" cy="24" r="24" fill="#12489e" />
      <path d="M24 8v5" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="24" cy="7.5" r="2.5" fill="#fb923c" />
      <rect x="11" y="13" width="26" height="21" rx="9" fill="#ffffff" />
      <circle cx="19" cy="22.5" r="3" fill="#0b2559" />
      <circle cx="29" cy="22.5" r="3" fill="#0b2559" />
      <path d="M19 28.5c3 2.4 7 2.4 10 0" stroke="#0b2559" strokeWidth="2" strokeLinecap="round" fill="none" />
      <rect x="7" y="20" width="4" height="8" rx="2" fill="#fb923c" />
      <rect x="37" y="20" width="4" height="8" rx="2" fill="#fb923c" />
      <path d="M14 42c2-5 6-6 10-6s8 1 10 6" fill="#ffffff" opacity="0.85" />
    </svg>
  )
}
