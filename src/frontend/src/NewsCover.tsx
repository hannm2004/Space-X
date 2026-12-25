import { useState } from 'react'

// Ảnh minh họa chụp sẵn cho ba bài mới nhất (public/minh-hoa/<slug>.webp, nguồn ở docs/NGUON-ANH.md).
const NEWS_PHOTOS = new Set(['bat-dau-voi-tin-hoc-van-phong', 'lo-trinh-tu-hoc-lap-trinh', 'nam-thoi-quen-an-toan-thong-tin'])

// Phần đầu thẻ tin: ảnh 16:9 kèm nhãn chủ đề ở góc dưới. Bài chưa có ảnh (hoặc ảnh lỗi) thì dùng dải màu `fallback`.
export default function NewsCover({ slug, tag, fallback }: { slug: string; tag: string; fallback: string }) {
  const [failed, setFailed] = useState(false)
  const photo = NEWS_PHOTOS.has(slug) && !failed
  return (
    <span className={`relative flex aspect-video items-end overflow-hidden p-4 ${photo ? 'bg-sunken' : fallback}`}>
      {photo && (
        <img
          src={`/minh-hoa/${slug}.webp`}
          alt=""
          width={800}
          height={450}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <span className="relative rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink shadow-card">{tag}</span>
    </span>
  )
}
