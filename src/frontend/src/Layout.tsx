import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { SECONDARY } from './buttons'
import { fetchCategories } from './catalogApi'
import { useCart } from './cartStore'
import ChatWidget from './ChatWidget'
import CourseMenu from './CourseMenu'
import { CartIcon, CloseIcon, HomeIcon, MenuIcon } from './icons'
import { useLoad } from './useLoad'
import HealthStatus from './HealthStatus'
import HeaderSearch from './HeaderSearch'
import ThemeToggle from './ThemeToggle'
import { FEEDBACK_URL } from './links'
import { useAuth } from './useAuth'

// Mục điều hướng ở đầu trang: nền nhạt màu nhấn khi đang ở khu vực đó (aria-current báo cho trình đọc màn hình).
const NAV_LINK =
  'rounded-md px-3 py-2 text-[0.9375rem] font-semibold text-on-brand-muted hover:bg-white/10 hover:text-on-brand aria-[current=page]:bg-white/15 aria-[current=page]:text-on-brand'

// Đầu trang và chân trang luôn nền navy nên chỉ dùng bản logo vẽ cho nền tối.
// alt rỗng: tên thương hiệu đã có bằng chữ ngay bên cạnh, để trình đọc màn hình không đọc hai lần.
// width/height theo tỉ lệ 200:140 của tệp SVG để trình duyệt giữ chỗ.
function BrandLogo() {
  return <img src="/logo-mark-on-dark.svg" alt="" width={46} height={32} className="h-8 w-auto" />
}

function PrimaryNav({ isSignedIn, isAdmin }: { isSignedIn: boolean; isAdmin: boolean }) {
  const { pathname } = useLocation()
  // Danh sách, trang khóa và trang bài đều thuộc mục "Khóa học".
  const inCourses =
    pathname === '/danh-sach-khoa-hoc' || pathname.startsWith('/khoa-hoc/') || pathname.startsWith('/bai/')
  const current = (active: boolean) => (active ? 'page' : undefined)

  const links: { to: string; label: string; active: boolean }[] = [
    ...(isSignedIn
      ? [{ to: '/khoa-hoc-cua-toi', label: 'Khóa học của tôi', active: pathname === '/khoa-hoc-cua-toi' || pathname.startsWith('/don-hang') }]
      : []),
    { to: '/tin-tuc', label: 'Tin tức', active: pathname.startsWith('/tin-tuc') },
    { to: '/huong-dan-thanh-toan', label: 'Hướng dẫn thanh toán', active: pathname === '/huong-dan-thanh-toan' },
    { to: '/lien-he', label: 'Liên hệ', active: pathname === '/lien-he' },
    { to: '/#hoi-dap', label: 'Hỏi đáp', active: false },
  ]

  return (
    // Màn hẹp xếp dọc (nằm trong menu gập), từ md trở lên là một hàng.
    <nav aria-label="Chính" className="flex flex-col items-start md:flex-row md:flex-wrap md:items-center md:gap-x-1">
      <Link to="/" aria-label="Trang chủ" title="Trang chủ" className={`${NAV_LINK} flex items-center`} aria-current={current(pathname === '/')}>
        <HomeIcon />
        <span aria-hidden="true" className="ml-2 md:hidden">
          Trang chủ
        </span>
      </Link>
      <CourseMenu active={inCourses} linkClass={NAV_LINK} />
      {links.map(({ to, label, active }) => (
        <Link key={to} to={to} className={NAV_LINK} aria-current={current(active)}>
          {label}
        </Link>
      ))}
      {isAdmin && (
        <Link to="/quan-tri" className={NAV_LINK} aria-current={current(pathname.startsWith('/quan-tri'))}>
          Quản trị
        </Link>
      )}
    </nav>
  )
}

function CartLink() {
  const { ids } = useCart()
  const { pathname } = useLocation()
  return (
    <Link
      to="/gio-hang"
      aria-label={`Giỏ hàng, ${ids.length} khóa`}
      title="Giỏ hàng"
      aria-current={pathname === '/gio-hang' ? 'page' : undefined}
      className="btn-icon relative"
    >
      <CartIcon />
      {ids.length > 0 && (
        <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-highlight px-1 text-xs font-bold text-on-highlight">
          {ids.length}
        </span>
      )}
    </Link>
  )
}

// Khu vực tài khoản ở góc phải. Chưa biết trạng thái (đang hỏi /api/me) thì không hiện gì để tránh nháy
// giữa "Đăng nhập" và tên người dùng.
function AccountNav() {
  const { state, signOut } = useAuth()
  const navigate = useNavigate()
  const [logoutFailed, setLogoutFailed] = useState(false)

  if (state.status === 'loading') return null

  if (state.status === 'anonymous') {
    return (
      <nav aria-label="Tài khoản" className="flex items-center gap-2">
        <Link to="/dang-nhap" className={NAV_LINK}>
          Đăng nhập
        </Link>
        <Link to="/dang-ky" className="btn btn-highlight btn-sm">
          Đăng ký
        </Link>
      </nav>
    )
  }

  async function handleLogout() {
    setLogoutFailed(false)
    try {
      // Về trang chủ (công khai) trước khi đổi trạng thái; nếu để sau, trang đang mở (ví dụ đổi mật khẩu) thấy
      // "chưa đăng nhập" và kịp tự chuyển sang trang đăng nhập.
      navigate('/')
      await signOut()
    } catch {
      // Đăng xuất lỗi thì session vẫn còn ở máy chủ: giữ trạng thái đăng nhập để người dùng thử lại.
      setLogoutFailed(true)
    }
  }

  const initial = state.user.displayName.trim().charAt(0).toUpperCase() || '?'
  return (
    <nav aria-label="Tài khoản" className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Link to="/ho-so" className="flex items-center gap-2 rounded-md py-1 pr-2 text-on-brand hover:bg-white/10">
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-highlight text-sm font-bold text-on-highlight">
          {initial}
        </span>
        <span className="max-w-32 truncate text-[0.9375rem] font-medium">{state.user.displayName}</span>
      </Link>
      <button type="button" onClick={handleLogout} className={SECONDARY}>
        Đăng xuất
      </button>
      {logoutFailed && (
        <p role="alert" className="w-full rounded-md bg-surface px-2 py-1 text-sm text-danger">
          Không đăng xuất được. Hãy thử lại.
        </p>
      )}
    </nav>
  )
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-bold uppercase tracking-wide text-on-brand">{title}</h2>
      <ul className="mt-3 space-y-2">{children}</ul>
    </div>
  )
}

const FOOTER_LINK = 'text-on-brand-muted hover:text-on-brand hover:underline'

// Nhóm chương trình lấy từ máy chủ. Đang tải hoặc lỗi thì cột vẫn còn liên kết tới danh sách đầy đủ, không báo lỗi:
// chân trang không được làm phiền trang đang xem.
function CourseColumn() {
  const { state } = useLoad(fetchCategories, 'footer-categories')
  const categories = state.kind === 'ok' ? state.data : []
  return (
    <FooterColumn title="Khóa học">
      <li>
        <Link to="/danh-sach-khoa-hoc" className={FOOTER_LINK}>
          Tất cả khóa học
        </Link>
      </li>
      {categories.map((category) => (
        <li key={category.id}>
          <Link to={`/danh-sach-khoa-hoc?nhom=${encodeURIComponent(category.slug)}`} className={FOOTER_LINK}>
            {category.name}
          </Link>
        </li>
      ))}
    </FooterColumn>
  )
}

// Khung chung của mọi trang: thanh đầu trang, vùng nội dung của trang đang mở và chân trang.
export default function Layout() {
  const { state } = useAuth()
  const isSignedIn = state.status === 'authenticated'
  const isAdmin = state.status === 'authenticated' && state.user.role === 'ADMIN'
  // Menu gập của màn hẹp. Nhớ mở ở trang nào để chuyển trang thì tự đóng.
  const { key: pageKey } = useLocation()
  const [menuAt, setMenuAt] = useState<string | null>(null)
  const menuOpen = menuAt === pageKey
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  function closeMenuOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !menuOpen) return
    setMenuAt(null)
    menuButtonRef.current?.focus()
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Mục đầu tiên khi bấm Tab: nhảy thẳng tới nội dung, khỏi đi qua cả thanh đầu trang ở mỗi trang. Chỉ hiện khi có focus. */}
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold focus:shadow-lift"
      >
        Bỏ qua tới nội dung
      </a>
      {/* Mọi trang đều báo đây là môi trường thử nghiệm (D40). */}
      <p className="border-b border-warn/40 bg-sunken px-4 py-1 text-center text-xs font-medium text-warn sm:py-1.5 sm:text-sm">
        Môi trường thử nghiệm: đồ án sinh viên, không thu tiền thật.
      </p>
      <header onKeyDown={closeMenuOnEscape} className="site-header relative z-30 shadow-lift md:sticky md:top-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo />
            <span className="flex flex-col leading-none">
              {/* translate="no": tên riêng, trình duyệt không được dịch. Dòng phụ là tiếng Việt thường nên vẫn cho dịch. */}
              <span translate="no" className="text-xl font-extrabold tracking-tight text-on-brand">
                SPACE-X
              </span>
              <span className="mt-1 hidden text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-on-brand-muted sm:block">
                Trung tâm Tin học
              </span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <HeaderSearch />
            <ThemeToggle />
            <CartLink />
            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="menu-tai-khoan menu-chinh"
              onClick={() => setMenuAt(menuOpen ? null : pageKey)}
              className="btn-icon md:hidden"
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
          <div id="menu-tai-khoan" className={`${menuOpen ? 'flex' : 'hidden'} w-full justify-end md:flex md:w-auto`}>
            <AccountNav />
          </div>
        </div>
        <div id="menu-chinh" className={`${menuOpen ? 'block' : 'hidden'} border-t border-white/10 md:block`}>
          <div className="mx-auto max-w-6xl px-2 py-1 sm:px-4">
            <PrimaryNav isSignedIn={isSignedIn} isAdmin={isAdmin} />
          </div>
        </div>
      </header>

      <main id="noi-dung" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="site-footer mt-8">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-on-brand">
              <BrandLogo />
              <span translate="no">SPACE-X</span>
            </p>
            <p className="mt-3 max-w-xs">Trung tâm Tin học SPACE-X: khóa học và học liệu trực tuyến.</p>
            <p className="mt-2 max-w-xs">Đồ án sinh viên, môi trường thử nghiệm, không thu tiền thật.</p>
          </div>
          <CourseColumn />
          <FooterColumn title="Hỗ trợ">
            <li>
              <Link to="/huong-dan-thanh-toan" className={FOOTER_LINK}>
                Cách mua khóa học
              </Link>
            </li>
            <li>
              <Link to="/lien-he" className={FOOTER_LINK}>
                Liên hệ trung tâm
              </Link>
            </li>
            <li>
              <Link to="/gioi-thieu" className={FOOTER_LINK}>
                Giới thiệu
              </Link>
            </li>
            <li>
              <Link to="/#hoi-dap" className={FOOTER_LINK}>
                Câu hỏi thường gặp
              </Link>
            </li>
            <li>
              <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className={FOOTER_LINK}>
                Góp ý, báo lỗi
              </a>
            </li>
          </FooterColumn>
          <FooterColumn title="Pháp lý">
            <li>
              <Link to="/chinh-sach-bao-mat" className={FOOTER_LINK}>
                Chính sách bảo mật
              </Link>
            </li>
            <li>
              <Link to="/dieu-khoan-su-dung" className={FOOTER_LINK}>
                Điều khoản sử dụng
              </Link>
            </li>
            <li>
              <Link to="/ban-quyen" className={FOOTER_LINK}>
                Bản quyền
              </Link>
            </li>
          </FooterColumn>
        </div>
        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 pb-20 text-sm sm:px-6 sm:pb-4">
            <p>© 2026 Space-X</p>
            <HealthStatus />
          </div>
        </div>
      </footer>
      <ChatWidget />
    </div>
  )
}
