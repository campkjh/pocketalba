import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import AppShell from './shop/AppShell';
import { PageHeader } from './shop/ui';
import Reserve from './shop/pages/Reserve';
import { MyReservations, ReservationLookup, MyReviews, MyCoupons, ShopReviews } from './shop/pages/My';
import { AdultGate, OlShell } from './ol/ui';
import VipHome, { VipApply, VipLife } from './ol/pages/Vip';
import Partners, { PartnerDetail } from './ol/pages/Partners';
import Managers, { ManagerDetail } from './ol/pages/Managers';
import Community, { CommunityPost, CommunityWrite } from './ol/pages/Community';
import MyPage, { MyAds, MyFavs, MyManagerForm, MyMembership, MyPoints, MyPurchases, MySettings } from './ol/pages/MyPage';
import { JoinBusiness, JoinChoice, JoinUser, Login as OlLogin } from './ol/pages/Join';
import Intro from './ol/pages/Intro';
import OwnerShops from './shop/pages/owner/OwnerShops';
import OwnerShopForm from './shop/pages/owner/OwnerShopForm';
import OwnerReservations from './shop/pages/owner/OwnerReservations';
import { AdminHome, AdminApplications, AdminMembers, AdminPartners, AdminManagers, AdminCommunity, AdminReservations, AdminAds } from './ol/admin/pages';
import { NEW_ADMIN_PATHS } from './ol/admin/kit';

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

// 예전 밝은 화면(예약·사장님·공지) 은 그대로, 나머지는 ONE LINE 검정·금 틀
const LIGHT = [/^\/reserve\//, /^\/my\/(reservations|reviews|coupons)/, /^\/reservations\//, /^\/business/, /^\/notifications/, /^\/notices/, /^\/shops\/[^/]+\/reviews/];
function Frame({ children }: { children: import('react').ReactNode }) {
  const { pathname } = useLocation();
  // 밤의천하 어드민(검정·금, 자체 틀) / 예전 포켓알바 관리 메뉴(밝은 틀)
  if (NEW_ADMIN_PATHS.includes(pathname.replace(/\/$/, '') || '/')) return <>{children}</>;
  if (pathname.startsWith('/admin')) return <Layout>{children}</Layout>;
  if (LIGHT.some(r => r.test(pathname))) return <AppShell>{children}</AppShell>;
  return <OlShell>{children}</OlShell>;
}

const adult = (el: JSX.Element) => <AdultGate>{el}</AdultGate>;
function ToPartner() { const { id } = useParams(); return <Navigate to={`/partners/${id}`} replace />; }

// 예전 화면(공지·알림·로그인·가입)을 앱 칸 안에 머리줄과 함께
function Plain({ title, children }: { title: string; children: import('react').ReactNode }) {
  return <div className="min-h-screen bg-white"><PageHeader title={title} /><div className="p-4">{children}</div></div>;
}

const biz = (el: JSX.Element) => <RequireRole role={['BUSINESS', 'ADMIN']}>{el}</RequireRole>;
const admin = (el: JSX.Element) => <RequireRole role="ADMIN">{el}</RequireRole>;

// 첫 화면: 로그인 안 했으면 시안 첫 화면(/welcome)으로, 했으면 VIP 홈(261214)
function RootGate() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <VipHome /> : <Navigate to="/welcome" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <Frame>
          <Routes>
            {/* ViP 탭 (성인 인증 전에도 보임) */}
            <Route path="/" element={<RootGate />} />
            <Route path="/welcome" element={<Intro />} />
            <Route path="/vip/apply/:tier" element={<VipApply />} />
            <Route path="/vip/life/:key" element={<VipLife />} />
            <Route path="/login" element={<OlLogin />} />
            <Route path="/join" element={<JoinChoice />} />
            <Route path="/join/user" element={<JoinUser />} />
            <Route path="/join/business" element={<JoinBusiness />} />

            {/* 이후부터 19세 인증 */}
            <Route path="/partners" element={adult(<Partners />)} />
            <Route path="/partners/:id" element={adult(<PartnerDetail />)} />
            <Route path="/managers" element={adult(<Managers />)} />
            <Route path="/managers/:id" element={adult(<ManagerDetail />)} />
            <Route path="/community" element={adult(<Community />)} />
            <Route path="/community/write" element={adult(<CommunityWrite />)} />
            <Route path="/community/:id" element={adult(<CommunityPost />)} />
            <Route path="/my" element={adult(<MyPage />)} />
            <Route path="/my/points" element={adult(<MyPoints />)} />
            <Route path="/my/ads" element={adult(<MyAds />)} />
            <Route path="/my/manager" element={adult(<MyManagerForm />)} />
            <Route path="/my/purchases" element={adult(<MyPurchases />)} />
            <Route path="/my/favorites" element={adult(<MyFavs />)} />
            <Route path="/my/membership" element={adult(<MyMembership />)} />
            <Route path="/my/settings" element={adult(<MySettings />)} />

            {/* 예약(밝은 화면 유지) */}
            <Route path="/shops/:id/reviews" element={<ShopReviews />} />
            <Route path="/reserve/:shopId" element={adult(<Reserve />)} />
            <Route path="/reservations/lookup" element={<ReservationLookup />} />
            <Route path="/my/reservations" element={<MyReservations />} />
            <Route path="/my/reviews" element={<MyReviews />} />
            <Route path="/my/coupons" element={<MyCoupons />} />

            <Route path="/notifications" element={<Plain title="알림"><Notifications /></Plain>} />
            <Route path="/notices" element={<Plain title="공지사항"><NoticeList /></Plain>} />
            <Route path="/notices/:id" element={<Plain title="공지사항"><NoticeDetail /></Plain>} />

            <Route path="/business/shops" element={biz(<OwnerShops />)} />
            <Route path="/business/shops/new" element={biz(<OwnerShopForm />)} />
            <Route path="/business/shops/:id/edit" element={biz(<OwnerShopForm />)} />
            <Route path="/business/reservations" element={biz(<OwnerReservations />)} />
            <Route path="/business/*" element={<Navigate to="/business/shops" replace />} />

            <Route path="/admin" element={admin(<AdminHome />)} />
            <Route path="/admin/membership" element={admin(<AdminApplications />)} />
            <Route path="/admin/members" element={admin(<AdminMembers />)} />
            <Route path="/admin/partners" element={admin(<AdminPartners />)} />
            <Route path="/admin/managers" element={admin(<AdminManagers />)} />
            <Route path="/admin/community" element={admin(<AdminCommunity />)} />
            <Route path="/admin/reservations" element={admin(<AdminReservations />)} />
            <Route path="/admin/ads" element={admin(<AdminAds />)} />
            <Route path="/admin/shops" element={<Navigate to="/admin/partners" replace />} />
            <Route path="/admin/legacy" element={admin(<AdminDashboard />)} />
            <Route path="/admin/jobs" element={admin(<AdminJobs />)} />
            <Route path="/admin/banners" element={admin(<AdminBanners />)} />
            <Route path="/admin/users" element={admin(<AdminUsers />)} />
            <Route path="/admin/recharge" element={admin(<AdminRecharge />)} />
            <Route path="/admin/keywords" element={admin(<AdminKeywords />)} />
            <Route path="/admin/coupons" element={admin(<AdminCoupons />)} />
            <Route path="/admin/config" element={admin(<AdminConfig />)} />
            <Route path="/admin/shorts" element={admin(<AdminShorts />)} />
            <Route path="/admin/notices" element={admin(<AdminNotices />)} />

            {/* 예전 주소 */}
            <Route path="/shops/:id" element={<ToPartner />} />
            <Route path="/nearby" element={<Navigate to="/partners?view=map" replace />} />
            <Route path="/search" element={<Navigate to="/partners" replace />} />
            <Route path="/talk" element={<Navigate to="/community?board=FREE" replace />} />
            <Route path="/talk/write" element={<Navigate to="/community/write?board=FREE" replace />} />
            <Route path="/my/recent" element={<Navigate to="/my/favorites" replace />} />
            <Route path="/register" element={<Navigate to="/join" replace />} />
            <Route path="/register/user" element={<Navigate to="/join/user" replace />} />
            <Route path="/register/business" element={<Navigate to="/join/business" replace />} />
            <Route path="/map" element={<Navigate to="/partners?view=map" replace />} />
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
