import type { SalesStats } from './adminApi'
import { formatVnd } from './courseLabels'

type Day = SalesStats['daily'][number]

// Số ngày do máy chủ quyết định (SalesStatsService).
const TITLE = 'Doanh thu 14 ngày gần nhất'

// "2026-11-29" thành "29/11/2026"; không qua Date để khỏi lệch ngày theo múi giờ người xem.
function fullDate(iso: string): string {
  return iso.split('-').reverse().join('/')
}

function shortDate(iso: string): string {
  return fullDate(iso).slice(0, 5)
}

// Biểu đồ cột một chuỗi số liệu: một màu, một trục, giá trị cao nhất ghi trực tiếp, trỏ vào cột để xem từng ngày.
// Cột chỉ để nhìn; trình đọc màn hình và người cần số chính xác dùng bảng bên dưới.
export default function RevenueChart({ daily }: { daily: Day[] }) {
  const max = Math.max(0, ...daily.map((day) => day.revenueVnd))

  return (
    <figure aria-label={TITLE} className="rounded-xl border border-line bg-surface p-4 shadow-card">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-lg font-semibold">{TITLE}</span>
        {max > 0 && <span className="text-sm text-muted">{`Ngày cao nhất: ${formatVnd(max)}`}</span>}
      </figcaption>
      {max === 0 ? (
        <p className="mt-3 text-muted">Chưa có doanh thu trong 14 ngày gần nhất.</p>
      ) : (
        <>
          <div aria-hidden="true" className="mt-4 flex h-40 items-stretch gap-0.5 border-b border-line-strong">
            {daily.map((day) => (
              <div
                key={day.date}
                title={`${fullDate(day.date)}: ${formatVnd(day.revenueVnd)}, ${day.orders} đơn`}
                className="group flex min-w-0 flex-1 items-end justify-center rounded-t hover:bg-sunken"
              >
                <div
                  data-testid="revenue-bar"
                  className="w-full max-w-8 rounded-t bg-accent group-hover:opacity-80"
                  style={{ height: day.revenueVnd === 0 ? 0 : `max(2px, ${(day.revenueVnd / max) * 100}%)` }}
                />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="mt-1 flex justify-between text-xs text-muted">
            <span>{shortDate(daily[0].date)}</span>
            <span>{shortDate(daily[daily.length - 1].date)}</span>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-muted">Xem bảng số liệu</summary>
            <div className="mt-2 overflow-x-auto">
              <table aria-label="Doanh thu theo ngày" className="w-full text-left">
                <thead>
                  <tr className="border-b border-line">
                    <th scope="col" className="py-1 pr-3">
                      Ngày
                    </th>
                    <th scope="col" className="py-1 pr-3 text-right">
                      Số đơn
                    </th>
                    <th scope="col" className="py-1 text-right">
                      Doanh thu
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {daily.map((day) => (
                    <tr key={day.date} className="border-b border-line last:border-b-0">
                      <td className="py-1 pr-3">{fullDate(day.date)}</td>
                      <td className="py-1 pr-3 text-right tabular-nums">{day.orders}</td>
                      <td className="py-1 text-right tabular-nums">{formatVnd(day.revenueVnd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </figure>
  )
}
