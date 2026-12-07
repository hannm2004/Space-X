// Rời khỏi ứng dụng sang trang ngoài (trang trả tiền của cổng thanh toán). Tách riêng để test thay được.
export function redirectTo(url: string): void {
  window.location.assign(url)
}
