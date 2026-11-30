import qrcode from 'qrcode-generator'

// Viền trắng bắt buộc quanh mã QR, tính bằng số ô.
const QUIET_ZONE = 4

// Vẽ mã QR chuyển khoản ngay trong trình duyệt thành SVG: nội dung đơn không gửi cho dịch vụ nào. Màu cố định đen trên
// trắng (không theo chế độ tối) vì máy quét cần tương phản đó.
export default function TransferQr({ payload }: { payload: string }) {
  // 0: tự chọn cỡ nhỏ nhất chứa đủ nội dung; M: chịu được khoảng 15% mã bị che hoặc mờ.
  const qr = qrcode(0, 'M')
  qr.addData(payload)
  qr.make()
  const size = qr.getModuleCount()
  let path = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`
    }
  }
  const total = size + 2 * QUIET_ZONE

  return (
    <svg
      role="img"
      aria-label="Mã QR chuyển khoản"
      viewBox={`-${QUIET_ZONE} -${QUIET_ZONE} ${total} ${total}`}
      shapeRendering="crispEdges"
      className="size-56 max-w-full rounded-lg border border-line"
    >
      <rect x={-QUIET_ZONE} y={-QUIET_ZONE} width={total} height={total} fill="#ffffff" />
      <path d={path} fill="#000000" />
    </svg>
  )
}
