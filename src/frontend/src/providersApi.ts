import { apiRequest } from './client'
import { asRecord } from './parse'

// Các cách đăng nhập máy chủ đang bật: GET /api/auth/providers (công khai).
export async function fetchGoogleEnabled(): Promise<boolean> {
  return asRecord(await apiRequest('GET', '/api/auth/providers')).google === true
}
