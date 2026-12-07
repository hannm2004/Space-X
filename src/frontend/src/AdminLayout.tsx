import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth } from './useAuth'

const ITEMS = [
  { to: '/quan-tri', label: 'Tổng quan', end: true },
  { to: '/quan-tri/don-hang', label: 'Đơn hàng', end: false },
  { to: '/quan-tri/ghi-danh', label: 'Ghi danh', end: false },
  { to: '/quan-tri/nguoi-dung', label: 'Người dùng', end: false },
  { to: '/quan-tri/nhom-khoa', label: 'Nhóm khóa', end: false },
  { to: '/quan-tri/khoa-hoc', label: 'Khóa học', end: false },
  { to: '/quan-tri/module', label: 'Module', end: false },
  { to: '/quan-tri/bai-hoc', label: 'Bài học', end: false },
]

// Khung của khu quản trị: thanh mục riêng phía trên nội dung. Chỉ hiện với Admin; khách và học sinh vẫn thấy câu
// "không có quyền" hoặc được chuyển sang đăng nhập do từng trang tự xử lý, không thấy các mục quản lý.
export default function AdminLayout() {
  const { state } = useAuth()
  const isAdmin = state.status === 'authenticated' && state.user.role === 'ADMIN'

  return (
    <>
      {isAdmin && (
        <nav aria-label="Quản trị" className="-mt-2 mb-8 flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
          {ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className="-mb-px border-b-2 border-transparent py-2 text-[0.9375rem] font-medium text-muted hover:border-line-strong hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-accent"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      )}
      {/* Các trang quản trị nạp lười (lazy) nên cần Suspense; học viên không bao giờ tải phần mã này. */}
      <Suspense fallback={<p role="status" className="text-muted">Đang tải...</p>}>
        <Outlet />
      </Suspense>
    </>
  )
}
