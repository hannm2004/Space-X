import { useState, type ReactNode } from 'react'

type Props = {
  slug: string
  /** Ảnh bìa do Admin tải lên; thiếu hoặc null thì vẽ hình mặc định. */
  coverImageUrl?: string | null
  className?: string
  /** Có ảnh minh họa theo slug thì dùng khi khóa chưa có ảnh bìa riêng. Trang quản trị tắt để thấy đúng khóa nào chưa tải ảnh. */
  sitePhoto?: boolean
  /** Ảnh nằm ở màn hình đầu (đầu trang khóa): tải ngay và ưu tiên cao. Mặc định tải lười cho ảnh nằm dưới. */
  priority?: boolean
}

const WIDTH = 320
const HEIGHT = 180

// Ảnh minh họa chụp sẵn (public/minh-hoa/<slug>.webp, nguồn ghi ở docs/NGUON-ANH.md). Chỉ liệt kê khóa có file để
// không gọi đường dẫn không có.
const SITE_PHOTOS = new Set([
  'tin-hoc-6',
  'tin-hoc-7',
  'tin-hoc-8',
  'tin-hoc-9',
  'tin-hoc-10',
  'tin-hoc-11',
  'tin-hoc-12',
  'python-co-ban',
  'sql-nhap-mon',
  'excel-van-phong',
])

// Cặp màu chuyển sắc của hình mặc định; chữ và hình trắng đọc được trên cả sáu.
const PALETTES: [string, string][] = [
  ['#0b3d91', '#1d6fe0'],
  ['#3b1d8f', '#7c4dff'],
  ['#064e4a', '#0d8f7e'],
  ['#8a2c0b', '#e26f12'],
  ['#831843', '#d6246f'],
  ['#0f172a', '#2563eb'],
]

type Topic = 'sheet' | 'document' | 'data' | 'network' | 'code' | 'ai' | 'computer'

// Biểu tượng nét trên lưới 24x24, tự vẽ.
const ICONS: Record<Topic, ReactNode> = {
  sheet: <path d="M3 4h18v16H3z M3 9h18 M3 14.5h18 M9 4v16 M15 4v16" />,
  document: <path d="M6 3h8l5 5v13H6z M14 3v5h5 M9 12h7 M9 15.5h7 M9 8.5h2" />,
  data: <path d="M4 20h16 M7 20v-6 M12 20V6 M17 20v-9 M5 9l5-5 4 3 5-4" />,
  network: (
    <path d="M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M5 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M19 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4z M12 7v5 M12 12l-6 5 M12 12l6 5" />
  ),
  code: <path d="M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16" />,
  ai: <path d="M7 7h10v10H7z M10 10h4v4h-4z M9 3v4 M15 3v4 M9 17v4 M15 17v4 M3 9h4 M3 15h4 M17 9h4 M17 15h4" />,
  computer: <path d="M4 5h16v11H4z M2 19h20 M9 9l-2 2 2 2 M15 9l2 2-2 2" />,
}

// Đoán chủ đề từ slug (slug không dấu nên so theo từ).
function topicOf(slug: string): Topic {
  const words = new Set(slug.split('-'))
  const has = (...candidates: string[]) => candidates.some((word) => words.has(word))
  if (has('excel') || slug.includes('bang-tinh')) return 'sheet'
  if (has('word') || slug.includes('van-ban')) return 'document'
  if (has('data', 'sql') || slug.includes('du-lieu') || slug.includes('phan-tich')) return 'data'
  if (has('mang', 'network')) return 'network'
  if (has('python', 'java', 'web', 'code') || slug.includes('lap-trinh')) return 'code'
  if (has('ai') || slug.includes('tri-tue')) return 'ai'
  return 'computer'
}

// Công cụ có tên riêng: khóa nói về công cụ nào thì nhãn là tên công cụ đó.
const TOOLS: Record<string, string> = {
  python: 'Python',
  excel: 'Excel',
  word: 'Word',
  powerpoint: 'PowerPoint',
  sql: 'SQL',
  java: 'Java',
  react: 'React',
}

const TOPIC_LABELS: Record<Topic, string> = {
  sheet: 'Bảng tính',
  document: 'Văn bản',
  data: 'Dữ liệu',
  network: 'Mạng máy tính',
  code: 'Lập trình',
  ai: 'Trí tuệ AI',
  computer: 'Tin học',
}

// Nhãn lớn trên ảnh bìa. Slug không có dấu nên không ghép chữ từ slug: chỉ dùng tên viết sẵn ở trên hoặc số lớp.
function labelOf(slug: string): string {
  const grade = /^tin-hoc-(\d+)$/.exec(slug)
  if (grade) return `Lớp ${grade[1]}`
  const tool = slug.split('-').find((word) => Object.hasOwn(TOOLS, word))
  return tool ? TOOLS[tool] : TOPIC_LABELS[topicOf(slug)]
}

// Tổng mã ký tự của slug chọn màu, để cùng một khóa luôn ra cùng một hình và các thẻ cạnh nhau khác màu.
function paletteOf(slug: string): [string, string] {
  const sum = [...slug].reduce((total, character) => total + character.charCodeAt(0), 0)
  return PALETTES[sum % PALETTES.length]
}

// Hình mặc định khi khóa chưa có ảnh bìa: nền chuyển màu, biểu tượng theo chủ đề và nhãn ngắn. Nhờ vậy mọi khóa đều có
// ảnh bìa, kể cả khi Admin chưa tải ảnh lên.
function GeneratedCover({ slug }: { slug: string }) {
  const [from, to] = paletteOf(slug)
  const topic = topicOf(slug)
  const label = labelOf(slug)
  return (
    <div className="h-full w-full" style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx={292} cy={16} r={88} fill="#ffffff" opacity={0.08} />
        <circle cx={40} cy={190} r={74} fill="#ffffff" opacity={0.07} />
        {/* Ô cửa sổ phía sau biểu tượng. */}
        <rect x={188} y={34} width={104} height={104} rx={24} fill="#ffffff" opacity={0.16} />
        <g
          data-topic={topic}
          transform="translate(204 50) scale(3)"
          fill="none"
          stroke="#ffffff"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {ICONS[topic]}
        </g>
        <text x={22} y={36} fontSize={12} fontWeight={700} letterSpacing={2} fill="#ffffff" opacity={0.85}>
          SPACE-X
        </text>
        {/* Nhãn dài thì thu nhỏ để không đè lên ô biểu tượng. */}
        <text data-testid="cover-label" x={20} y={104} fontSize={label.length > 7 ? 23 : 40} fontWeight={800} fill="#ffffff">
          {label}
        </text>
      </svg>
    </div>
  )
}

// Ảnh bìa khóa học, tỉ lệ 16:9, chọn theo thứ tự: ảnh Admin tải lên, rồi ảnh minh họa theo slug, rồi hình vẽ mặc định
// (khi thiếu hoặc ảnh lỗi). Ảnh là phần trang trí (tên khóa luôn nằm ngay cạnh) nên alt để trống.
export default function CourseCover({ slug, coverImageUrl = null, sitePhoto = true, className = '', priority = false }: Props) {
  // Nhớ các đường dẫn đã lỗi để chuyển sang nguồn kế tiếp; đổi sang đường dẫn mới thì thử lại.
  const [failed, setFailed] = useState<string[]>([])
  const photoUrl = sitePhoto && SITE_PHOTOS.has(slug) ? `/minh-hoa/${slug}.webp` : null
  const candidates = [coverImageUrl, photoUrl].filter((url): url is string => url !== null && !failed.includes(url))
  const src = candidates[0] ?? null
  const kind = src === null ? 'generated' : src === photoUrl ? 'photo' : 'image'
  const grade = kind === 'photo' ? /^tin-hoc-(\d+)$/.exec(slug) : null
  return (
    <div data-testid="course-cover" data-kind={kind} className={`relative aspect-video overflow-hidden bg-sunken ${className}`}>
      {src !== null ? (
        <img
          src={src}
          alt=""
          width={WIDTH}
          height={HEIGHT}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailed((list) => [...list, src])}
          className="h-full w-full object-cover"
        />
      ) : (
        <GeneratedCover slug={slug} />
      )}
      {/* Khóa phổ thông giữ nhãn lớp trên ảnh chụp, như hình vẽ mặc định. */}
      {grade && (
        <span
          data-testid="cover-label"
          className="absolute left-3 top-3 rounded-full bg-surface px-3 py-1 text-sm font-bold text-ink shadow-card"
        >
          {`Lớp ${grade[1]}`}
        </span>
      )}
    </div>
  )
}
