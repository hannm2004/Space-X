import { lazy } from 'react'
import { Route, Routes } from 'react-router'
import AdminLayout from './AdminLayout'
import { AuthProvider } from './AuthContext'
import Layout from './Layout'
import AboutPage from './pages/AboutPage'
import ArticlePage from './pages/ArticlePage'
import CartPage from './pages/CartPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import CourseListPage from './pages/CourseListPage'
import CoursePage from './pages/CoursePage'
import HomePage from './pages/HomePage'
import LessonPage from './pages/LessonPage'
import LoginPage from './pages/LoginPage'
import MyCoursesPage from './pages/MyCoursesPage'
import MyOrdersPage from './pages/MyOrdersPage'
import NewsPage from './pages/NewsPage'
import NotFoundPage from './pages/NotFoundPage'
import OrderPage from './pages/OrderPage'
import { CopyrightPage, PrivacyPage, TermsPage } from './pages/PolicyPages'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'
import SearchPage from './pages/SearchPage'
import SitePage from './pages/SitePage'

// Khu quản trị chỉ Admin dùng: tách thành các tệp riêng, tải khi vào trang để bundle của học viên nhỏ hơn.
const AdminCoursesPage = lazy(() => import('./pages/AdminCoursesPage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'))
const AdminLessonEditPage = lazy(() => import('./pages/AdminLessonEditPage'))
const AdminLessonsPage = lazy(() => import('./pages/AdminLessonsPage'))
const AdminModulesPage = lazy(() => import('./pages/AdminModulesPage'))
const AdminOrdersPage = lazy(() => import('./pages/AdminOrdersPage'))
const AdminCategoriesPage = lazy(() => import('./pages/AdminCategoriesPage'))
const AdminEnrollmentsPage = lazy(() => import('./pages/AdminEnrollmentsPage'))
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'))

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="danh-sach-khoa-hoc" element={<CourseListPage />} />
          <Route path="khoa-hoc/:courseSlug" element={<CoursePage />} />
          <Route path="bai/:lessonSlug" element={<LessonPage />} />
          <Route path="khoa-hoc-cua-toi" element={<MyCoursesPage />} />
          <Route path="don-hang" element={<MyOrdersPage />} />
          <Route path="don-hang/:orderCode" element={<OrderPage />} />
          <Route path="gio-hang" element={<CartPage />} />
          <Route path="tin-tuc" element={<NewsPage />} />
          <Route path="tin-tuc/:articleSlug" element={<ArticlePage />} />
          <Route path="huong-dan-thanh-toan" element={<SitePage key="thanh-toan" slug="huong-dan-thanh-toan" />} />
          <Route path="lien-he" element={<SitePage key="lien-he" slug="lien-he" />} />
          <Route path="tim-kiem" element={<SearchPage />} />
          <Route path="dang-nhap" element={<LoginPage />} />
          <Route path="dang-ky" element={<RegisterPage />} />
          <Route path="ho-so" element={<ProfilePage />} />
          <Route path="doi-mat-khau" element={<ChangePasswordPage />} />
          <Route path="gioi-thieu" element={<AboutPage />} />
          <Route path="chinh-sach-bao-mat" element={<PrivacyPage />} />
          <Route path="dieu-khoan-su-dung" element={<TermsPage />} />
          <Route path="ban-quyen" element={<CopyrightPage />} />
          <Route path="quan-tri" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="nguoi-dung" element={<AdminUsersPage />} />
            <Route path="don-hang" element={<AdminOrdersPage />} />
            <Route path="ghi-danh" element={<AdminEnrollmentsPage />} />
            <Route path="nhom-khoa" element={<AdminCategoriesPage />} />
            <Route path="khoa-hoc" element={<AdminCoursesPage />} />
            <Route path="module" element={<AdminModulesPage />} />
            <Route path="bai-hoc" element={<AdminLessonsPage />} />
            <Route path="bai-hoc/moi" element={<AdminLessonEditPage />} />
            <Route path="bai-hoc/:lessonId/sua" element={<AdminLessonEditPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
