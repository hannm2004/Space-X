import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from './useAuth'

// Trang của riêng người đăng nhập: khách được chuyển sang đăng nhập rồi quay lại đúng trang. `children` chỉ được dựng
// khi đã đăng nhập nên các hook tải dữ liệu bên trong không gọi API với khách. Quyền thật do backend kiểm.
export default function LoginGate({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  const location = useLocation()

  if (state.status === 'loading') {
    return <p className="text-muted">Đang tải...</p>
  }
  if (state.status === 'anonymous') {
    return <Navigate to="/dang-nhap" replace state={{ from: location.pathname + location.search }} />
  }
  return <>{children}</>
}
