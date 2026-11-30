import { fetchMyCourses, type MyCourse } from './orderApi'
import { useAuth } from './useAuth'
import { useLoad } from './useLoad'

// Các khóa đã ghi danh của người đang đăng nhập. Khách thì không gọi API (kết quả là null), như useMyProgress.
export function useMyCourses() {
  const { state } = useAuth()
  const signedIn = state.status === 'authenticated'
  return useLoad<MyCourse[] | null>(
    () => (signedIn ? fetchMyCourses() : Promise.resolve(null)),
    signedIn ? 'my-courses' : 'anonymous',
  )
}
