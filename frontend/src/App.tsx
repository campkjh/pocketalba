import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';

import RegionJobs from './pages/RegionJobs';
import Login from './pages/Login';
import RegisterChoice from './pages/RegisterChoice';
import RegisterUser from './pages/RegisterUser';
import RegisterBusiness from './pages/RegisterBusiness';
import JobDetail from './pages/JobDetail';
import Search from './pages/Search';
import Notifications from './pages/Notifications';

import BusinessDashboard from './pages/business/Dashboard';
import JobForm from './pages/business/JobForm';
import JumpSettings from './pages/business/JumpSettings';
import BannerManage from './pages/business/BannerForm';
import MapPage from './pages/MapPage';
import MapSettings from './pages/business/MapSettings';

import MyApplications from './pages/user/MyApplications';
import MyScraps from './pages/user/MyScraps';

import Shorts from './pages/Shorts';
import MyPage from './pages/MyPage';
import ShortsUpload from './pages/business/ShortsUpload';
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
import Community from './pages/Community';
import { ToastProvider } from './lib/toast';

function RequireRole({ role, children }: { role: string | string[]; children: import('react').ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-64 text-gray-400">로딩 중...</div>;
  const roles = Array.isArray(role) ? role : [role];
  if (!user || !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
        <Layout>
          <Routes>
            {/* Public */}
            <Route path="/" element={<RegionJobs />} />
            <Route path="/region/:slug" element={<RegionJobs />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<RegisterChoice />} />
            <Route path="/register/user" element={<RegisterUser />} />
            <Route path="/register/business" element={<RegisterBusiness />} />
            <Route path="/jobs" element={<Navigate to="/" replace />} />
            <Route path="/jobs/:id" element={<JobDetail />} />
            <Route path="/search" element={<Search />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/shorts" element={<Shorts />} />
            <Route path="/my" element={<MyPage />} />
            <Route path="/notices" element={<NoticeList />} />
            <Route path="/notices/:id" element={<NoticeDetail />} />
            <Route path="/community" element={<Community />} />

            {/* User */}
            <Route path="/my/scraps" element={
              <RequireRole role={['USER', 'BUSINESS', 'ADMIN']}><MyScraps /></RequireRole>
            } />
            <Route path="/my/applications" element={
              <RequireRole role="USER"><MyApplications /></RequireRole>
            } />

            {/* Business */}
            <Route path="/business/dashboard" element={
              <RequireRole role="BUSINESS"><BusinessDashboard /></RequireRole>
            } />
            <Route path="/business/jobs/new" element={
              <RequireRole role="BUSINESS"><JobForm /></RequireRole>
            } />
            <Route path="/business/jobs/:id/edit" element={
              <RequireRole role="BUSINESS"><JobForm /></RequireRole>
            } />
            <Route path="/business/jump/:jobId" element={
              <RequireRole role="BUSINESS"><JumpSettings /></RequireRole>
            } />
            <Route path="/business/banners" element={
              <RequireRole role="BUSINESS"><BannerManage /></RequireRole>
            } />
            <Route path="/business/banners/new" element={
              <RequireRole role="BUSINESS"><BannerManage /></RequireRole>
            } />
            <Route path="/business/map" element={
              <RequireRole role="BUSINESS"><MapSettings /></RequireRole>
            } />
            <Route path="/business/shorts/new" element={
              <RequireRole role="BUSINESS"><ShortsUpload /></RequireRole>
            } />

            {/* Admin */}
            <Route path="/admin" element={
              <RequireRole role="ADMIN"><AdminDashboard /></RequireRole>
            } />
            <Route path="/admin/jobs" element={
              <RequireRole role="ADMIN"><AdminJobs /></RequireRole>
            } />
            <Route path="/admin/banners" element={
              <RequireRole role="ADMIN"><AdminBanners /></RequireRole>
            } />
            <Route path="/admin/users" element={
              <RequireRole role="ADMIN"><AdminUsers /></RequireRole>
            } />
            <Route path="/admin/recharge" element={
              <RequireRole role="ADMIN"><AdminRecharge /></RequireRole>
            } />
            <Route path="/admin/keywords" element={
              <RequireRole role="ADMIN"><AdminKeywords /></RequireRole>
            } />
            <Route path="/admin/coupons" element={
              <RequireRole role="ADMIN"><AdminCoupons /></RequireRole>
            } />
            <Route path="/admin/config" element={
              <RequireRole role="ADMIN"><AdminConfig /></RequireRole>
            } />
            <Route path="/admin/shorts" element={
              <RequireRole role="ADMIN"><AdminShorts /></RequireRole>
            } />
            <Route path="/admin/notices" element={
              <RequireRole role="ADMIN"><AdminNotices /></RequireRole>
            } />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
