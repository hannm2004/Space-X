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

export function InfoIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6 M12 7.5v.01" />
    </Icon>
  )
}

export function AlertIcon() {
  return (
    <Icon>
      <path d="M12 4l9 16H3z M12 10v4 M12 17v.01" />
    </Icon>
  )
}

export function PinIcon() {
  return (
    <Icon>
      <circle cx="12" cy="10" r="2.5" />
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    </Icon>
  )
}

export function PhoneIcon() {
  return (
    <Icon>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </Icon>
  )
}

export function MailIcon() {
  return (
    <Icon>
      <path d="M3 6h18v12H3z M3 7l9 6 9-6" />
    </Icon>
  )
}

export function ClockIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  )
}

export function QrIcon() {
  return (
    <Icon>
      <path d="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h3v3h-3z M20 14v.01 M20 20v-3 M14 20h3" />
    </Icon>
  )
}

export function RefundIcon() {
  return (
    <Icon>
      <path d="M4 10a8 8 0 1 1 1 7 M4 5v5h5" />
    </Icon>
  )
}

export function ChatIcon() {
  return (
    <Icon>
      <path d="M4 5h16v11H9l-5 4z M8 9h8 M8 12h5" />
    </Icon>
  )
}

export function HelpIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7 M12 17v.01" />
    </Icon>
  )
}

export function BookIcon() {
  return (
    <Icon>
      <path d="M4 5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2z M20 18v3H6a2 2 0 0 1-2-2" />
    </Icon>
  )
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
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
