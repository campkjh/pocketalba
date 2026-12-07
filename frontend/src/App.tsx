import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import AppShell from './shop/AppShell';
import { PageHeader } from './shop/ui';
import Home from './shop/pages/Home';
import Nearby from './shop/pages/Nearby';
import SearchPage from './shop/pages/SearchPage';
import ShopDetail from './shop/pages/ShopDetail';
import Reserve from './shop/pages/Reserve';
import Talk, { TalkWrite } from './shop/pages/Talk';
import { MyHome, MyReservations, ReservationLookup, MyFavorites, MyRecent, MyReviews, MyCoupons, ShopReviews } from './shop/pages/My';
import OwnerShops from './shop/pages/owner/OwnerShops';
import OwnerShopForm from './shop/pages/owner/OwnerShopForm';
import OwnerReservations from './shop/pages/owner/OwnerReservations';
import AdminShops from './pages/admin/AdminShops';

import Login from './pages/Login';
import RegisterChoice from './pages/RegisterChoice';
import RegisterUser from './pages/RegisterUser';
import RegisterBusiness from './pages/RegisterBusiness';
import Notifications from './pages/Notifications';



import AdminDashboard from './pages/admin/AdminDashboard';
import AdminJobs from './pages/admin/AdminJobs';
import AdminBanners from './pages/admin/AdminBanners';
import AdminUsers from './pages/admin/AdminUsers';
import AdminRecharge from './pages/admin/AdminRecharge';
import AdminConfig from './pages/admin/AdminConfig';
import AdminKeywords from './pages/admin/AdminKeywords';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminShorts from './pages/admin/AdminShorts';
import AdminNotices from './pages/admin/AdminNotices';
import NoticeList from './pages/NoticeList';
import NoticeDetail from './pages/NoticeDetail';
import { ToastProvider } from './lib/toast';

function RequireRole({ role, children }: { role: string | string[]; children: import('react').ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">로딩 중...</div>;
  const roles = Array.isArray(role) ? role : [role];
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function Frame({ children }: { children: import('react').ReactNode }) {
  const { pathname } = useLocation();
  if (pathname.startsWith('/admin')) return <Layout>{children}</Layout>;
  return <AppShell>{children}</AppShell>;
}

// 예전 화면(공지·알림·로그인·가입)을 앱 칸 안에 머리줄과 함께
function Plain({ title, children }: { title: string; children: import('react').ReactNode }) {
  return <div className="min-h-screen bg-white"><PageHeader title={title} /><div className="p-4">{children}</div></div>;
}

const biz = (el: JSX.Element) => <RequireRole role={['BUSINESS', 'ADMIN']}>{el}</RequireRole>;
const admin = (el: JSX.Element) => <RequireRole role="ADMIN">{el}</RequireRole>;

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <Frame>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/nearby" element={<Nearby />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/shops/:id" element={<ShopDetail />} />
            <Route path="/shops/:id/reviews" element={<ShopReviews />} />
            <Route path="/reserve/:shopId" element={<Reserve />} />
            <Route path="/reservations/lookup" element={<ReservationLookup />} />
            <Route path="/talk" element={<Talk />} />
            <Route path="/talk/write" element={<TalkWrite />} />

            <Route path="/my" element={<MyHome />} />
            <Route path="/my/reservations" element={<MyReservations />} />
            <Route path="/my/favorites" element={<MyFavorites />} />
            <Route path="/my/recent" element={<MyRecent />} />
            <Route path="/my/reviews" element={<MyReviews />} />
            <Route path="/my/coupons" element={<MyCoupons />} />

            <Route path="/login" element={<Plain title="로그인"><Login /></Plain>} />
            <Route path="/register" element={<Plain title="회원가입"><RegisterChoice /></Plain>} />
            <Route path="/register/user" element={<Plain title="일반 회원가입"><RegisterUser /></Plain>} />
            <Route path="/register/business" element={<Plain title="사장님 회원가입"><RegisterBusiness /></Plain>} />
            <Route path="/notifications" element={<Plain title="알림"><Notifications /></Plain>} />
            <Route path="/notices" element={<Plain title="공지사항"><NoticeList /></Plain>} />
            <Route path="/notices/:id" element={<Plain title="공지사항"><NoticeDetail /></Plain>} />

            <Route path="/business/shops" element={biz(<OwnerShops />)} />
            <Route path="/business/shops/new" element={biz(<OwnerShopForm />)} />
            <Route path="/business/shops/:id/edit" element={biz(<OwnerShopForm />)} />
            <Route path="/business/reservations" element={biz(<OwnerReservations />)} />
            <Route path="/business/*" element={<Navigate to="/business/shops" replace />} />

            <Route path="/admin" element={admin(<AdminDashboard />)} />
            <Route path="/admin/shops" element={admin(<AdminShops />)} />
            <Route path="/admin/jobs" element={admin(<AdminJobs />)} />
            <Route path="/admin/banners" element={admin(<AdminBanners />)} />
            <Route path="/admin/users" element={admin(<AdminUsers />)} />
            <Route path="/admin/recharge" element={admin(<AdminRecharge />)} />
            <Route path="/admin/keywords" element={admin(<AdminKeywords />)} />
            <Route path="/admin/coupons" element={admin(<AdminCoupons />)} />
            <Route path="/admin/config" element={admin(<AdminConfig />)} />
            <Route path="/admin/shorts" element={admin(<AdminShorts />)} />
            <Route path="/admin/notices" element={admin(<AdminNotices />)} />

            {/* 예전 구인 주소 */}
            <Route path="/community" element={<Navigate to="/talk" replace />} />
            <Route path="/map" element={<Navigate to="/nearby" replace />} />
            <Route path="/my/scraps" element={<Navigate to="/my/favorites" replace />} />
            <Route path="/my/applications" element={<Navigate to="/my/reservations" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Frame>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
