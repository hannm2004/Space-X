import { fetchCatalog, fetchCategories, type Category } from './catalogApi'
import { useLoad } from './useLoad'

// Chỉ các lĩnh vực đang có khóa học đã mở. API nhóm trả cả nhóm trống nên đối chiếu với danh sách khóa;
// danh sách khóa chưa tải được thì giữ đủ các nhóm (hiện thừa còn hơn mất lối vào), tải nhóm lỗi thì trả rỗng.
export function useActiveCategories(keep?: string): Category[] {
  const categories = useLoad(fetchCategories, 'categories')
  const catalog = useLoad(() => fetchCatalog(), 'catalog-all')
  if (categories.state.kind !== 'ok') return []
  if (catalog.state.kind !== 'ok') return categories.state.data
  const used = new Set(catalog.state.data.map((course) => course.category.slug))
  // Nhóm đang được chọn trên địa chỉ vẫn hiện để nút chọn phản ánh đúng, dù nhóm đó trống.
  return categories.state.data.filter((category) => used.has(category.slug) || category.slug === keep)
}
