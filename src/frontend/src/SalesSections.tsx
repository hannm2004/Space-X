import { Link } from 'react-router'
import type { SalesStats } from './adminApi'
import { Section, Stat } from './AdminStats'
import { DANGER, SECONDARY } from './buttons'
import { formatVnd } from './courseLabels'
import { formatDateTime, ORDER_STATUS_LABELS } from './orderLabels'

const CELL = 'px-3 py-2'
const TABLE_BOX = 'mt-3 overflow-x-auto rounded-xl border border-line bg-surface shadow-card'

export function SalesOverview({ sales }: { sales: SalesStats }) {
  return (
    <div>
      <Section title="Bán hàng">
        <Stat label="Tổng doanh thu" value={formatVnd(sales.revenueVnd)} />
        <Stat label="Doanh thu 30 ngày" value={formatVnd(sales.revenueLast30DaysVnd)} />
        <Stat label="Quyền học đang mở" value={sales.activeEnrollments} />
        <Stat label={ORDER_STATUS_LABELS.PENDING_PAYMENT} value={sales.orders.pending} />
        <Stat label={ORDER_STATUS_LABELS.PAID} value={sales.orders.paid} />
        <Stat label={ORDER_STATUS_LABELS.EXPIRED} value={sales.orders.expired} />
        <Stat label={ORDER_STATUS_LABELS.REFUNDED} value={sales.orders.refunded} />
      </Section>
      <div className="mt-3 flex flex-wrap gap-3">
        <Link to="/quan-tri/don-hang?trangThai=PENDING_PAYMENT" className={SECONDARY}>
          Xem đơn chờ xác nhận
        </Link>
        {sales.needsRefund > 0 && (
          <Link to="/quan-tri/don-hang?canHoan=1" className={DANGER}>
            {`${sales.needsRefund} đơn cần hoàn tiền`}
          </Link>
        )}
      </div>
    </div>
  )
}

export function TopCourses({ courses }: { courses: SalesStats['topCourses'] }) {
  if (courses.length === 0) return null
  return (
    <section>
      <h2 className="text-lg font-semibold">Khóa bán chạy</h2>
      <div className={TABLE_BOX}>
        <table aria-label="Khóa bán chạy" className="w-full text-left">
          <thead>
            <tr className="border-b border-line bg-sunken">
              <th scope="col" className={CELL}>
                Khóa
              </th>
              <th scope="col" className={`${CELL} text-right`}>
                Đơn đã trả
              </th>
              <th scope="col" className={`${CELL} text-right`}>
                Doanh thu
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => (
              <tr key={course.courseId} className="border-b border-line last:border-b-0">
                <td className={CELL}>{course.title}</td>
                <td className={`${CELL} text-right tabular-nums`}>{course.orders}</td>
                <td className={`${CELL} text-right tabular-nums`}>{formatVnd(course.revenueVnd)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function RecentOrders({ orders }: { orders: SalesStats['recentOrders'] }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">Đơn mới nhất</h2>
      {orders.length === 0 ? (
        <p className="mt-3 text-muted">Chưa có đơn hàng nào.</p>
      ) : (
        <div className={TABLE_BOX}>
          <table aria-label="Đơn mới nhất" className="w-full text-left">
            <thead>
              <tr className="border-b border-line bg-sunken">
                <th scope="col" className={CELL}>
                  Mã đơn
                </th>
                <th scope="col" className={CELL}>
                  Khóa
                </th>
                <th scope="col" className={`${CELL} text-right`}>
                  Số tiền
                </th>
                <th scope="col" className={CELL}>
                  Trạng thái
                </th>
                <th scope="col" className={CELL}>
                  Tạo lúc
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.code} className="border-b border-line last:border-b-0">
                  <td className={`${CELL} font-mono`}>
                    <Link to={`/quan-tri/don-hang?q=${encodeURIComponent(order.code)}`} className="link">
                      {order.code}
                    </Link>
                  </td>
                  <td className={CELL}>{order.courseTitle}</td>
                  <td className={`${CELL} text-right tabular-nums`}>{formatVnd(order.amountVnd)}</td>
                  <td className={CELL}>{ORDER_STATUS_LABELS[order.status]}</td>
                  <td className={`${CELL} whitespace-nowrap`}>{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
