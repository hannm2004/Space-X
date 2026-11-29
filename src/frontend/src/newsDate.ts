// "2026-11-28" thành "28/11/2026", không qua Date để không lệch ngày theo múi giờ.
export function formatDate(isoDay: string): string {
  const [year, month, day] = isoDay.split('-')
  return `${day}/${month}/${year}`
}
