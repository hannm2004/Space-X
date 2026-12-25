import type { ReactNode } from 'react'

const BENEFITS = [
  'Đọc trọn bài của các khóa miễn phí',
  'Lưu tiến độ và bấm "Học tiếp" để vào bài đang dở',
  'Xem lại khóa đã ghi danh và đơn hàng của bạn',
]

// Khung trang đăng nhập và đăng ký: biểu mẫu trong thẻ trắng cạnh phần giới thiệu quyền lợi (màn hẹp thì biểu mẫu đứng trước).
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl overflow-hidden my-6 rounded-2xl border border-line bg-surface shadow-lift md:grid-cols-[1.1fr_1fr]">
      <div className="p-6 sm:p-8">{children}</div>
      <aside aria-label="Tài khoản học viên" className="flex flex-col justify-center border-t border-line bg-accent-soft p-6 sm:p-8 md:border-l md:border-t-0">
        <p className="text-2xl font-extrabold leading-snug">Học Tin học theo nhịp của bạn</p>
        <ul className="mt-5 space-y-3">
          {BENEFITS.map((benefit) => (
            <li key={benefit} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-highlight text-sm font-bold text-on-highlight">
                ✓
              </span>
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  )
}
