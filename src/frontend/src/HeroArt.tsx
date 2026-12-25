// Hình minh họa của banner trang chủ, tự vẽ bằng SVG (không dùng ảnh của nơi khác): màn hình máy tính với mã lệnh và
// biểu đồ, cùng vài thẻ nổi. Chỉ để trang trí. Màu cố định: máy tính xám đậm và cam trang trí, đặt trên nền hero nhạt (chế độ tối vẫn đọc được vì có viền cam).
export default function HeroArt({ className = '' }: { className?: string }) {
  return (
    <div data-testid="hero-art" aria-hidden="true" className={className}>
      <svg viewBox="0 0 480 360" className="h-auto w-full" focusable="false">
        <circle cx="250" cy="180" r="170" fill="#ff782d" opacity="0.12" />
        <circle cx="250" cy="180" r="125" fill="#ff782d" opacity="0.14" />

        {/* Máy tính */}
        <rect x="92" y="72" width="300" height="196" rx="16" fill="#262626" stroke="#ff782d" strokeWidth="3" />
        <rect x="106" y="86" width="272" height="168" rx="8" fill="#1a1a1a" />
        <circle cx="120" cy="99" r="4" fill="#ff7a6b" />
        <circle cx="134" cy="99" r="4" fill="#ffc24d" />
        <circle cx="148" cy="99" r="4" fill="#53d58a" />
        <g strokeWidth="7" strokeLinecap="round">
          <path d="M122 124h52" stroke="#ff9d5c" />
          <path d="M186 124h34" stroke="#ffc24d" />
          <path d="M138 142h70" stroke="#53d58a" />
          <path d="M138 160h44" stroke="#ff9d5c" />
          <path d="M194 160h30" stroke="#ff9d5c" />
          <path d="M122 178h40" stroke="#c3a6ff" />
          <path d="M138 196h64" stroke="#53d58a" />
          <path d="M122 214h30" stroke="#ff9d5c" />
        </g>
        {/* Biểu đồ trong màn hình */}
        <rect x="246" y="118" width="118" height="116" rx="10" fill="#ffffff" opacity="0.09" />
        <rect x="262" y="188" width="16" height="32" rx="4" fill="#ff9d5c" />
        <rect x="288" y="166" width="16" height="54" rx="4" fill="#53d58a" />
        <rect x="314" y="178" width="16" height="42" rx="4" fill="#c3a6ff" />
        <rect x="340" y="142" width="16" height="78" rx="4" fill="#ff9d5c" />
        <path d="M262 164l30-22 24 12 38-28" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M60 268h364l-18 20c-3 3-6 4-10 4H88c-4 0-7-1-10-4z" fill="#ff782d" />
        <path d="M206 268h72l-6 8h-60z" fill="#262626" />

        {/* Thẻ nổi: bảng tính */}
        <g transform="translate(34 44)">
          <rect width="88" height="76" rx="14" fill="#ffffff" stroke="#eaeaea" strokeWidth="2" />
          <path d="M20 18h48v40H20z M20 31h48 M20 45h48 M36 18v40 M52 18v40" fill="none" stroke="#0d8f7e" strokeWidth="3" strokeLinejoin="round" />
        </g>
        {/* Thẻ nổi: cơ sở dữ liệu */}
        <g transform="translate(374 36)">
          <rect width="80" height="84" rx="14" fill="#ffffff" stroke="#eaeaea" strokeWidth="2" />
          <g fill="none" stroke="#2563eb" strokeWidth="3">
            <ellipse cx="40" cy="26" rx="20" ry="8" />
            <path d="M20 26v32c0 4.4 9 8 20 8s20-3.6 20-8V26 M20 42c0 4.4 9 8 20 8s20-3.6 20-8" />
          </g>
        </g>
        {/* Thẻ nổi: trợ lý */}
        <g transform="translate(368 202)">
          <rect width="92" height="66" rx="16" fill="#e26f12" />
          <path d="M22 66l-6 16 24-16z" fill="#e26f12" />
          <circle cx="28" cy="33" r="6" fill="#ffffff" />
          <circle cx="46" cy="33" r="6" fill="#ffffff" />
          <circle cx="64" cy="33" r="6" fill="#ffffff" />
        </g>
        {/* Thẻ nổi: mạng máy tính */}
        <g transform="translate(22 196)">
          <rect width="76" height="76" rx="14" fill="#ffffff" stroke="#eaeaea" strokeWidth="2" />
          <g stroke="#7c4dff" strokeWidth="3" fill="#ffffff">
            <path d="M38 24v18 M38 42L22 56 M38 42l16 14" fill="none" />
            <circle cx="38" cy="20" r="7" />
            <circle cx="20" cy="57" r="7" />
            <circle cx="56" cy="57" r="7" />
          </g>
        </g>
      </svg>
    </div>
  )
}
