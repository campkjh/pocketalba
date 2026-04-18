import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

function StatCard({ label, value, to, color }: { label: string; value: number | string; to: string; color: string }) {
  return (
    <Link to={to}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 hover:shadow-card-hover transition-shadow"
      >
        <p className="text-xs font-medium text-[#6B7280] mb-2">{label}</p>
        <p className={`text-2xl font-bold ${color}`}>{typeof value === 'number' ? value.toLocaleString() : value}</p>
      </motion.div>
    </Link>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, jobs: 0, pendingJobs: 0, pendingRecharge: 0, pendingBanners: 0 });
  useEffect(() => {
    api.get('/admin/users').then(r => {
      const users = Array.isArray(r.data) ? r.data : [];
      setStats(prev => ({ ...prev, users: users.length }));
    }).catch(() => {});
    api.get('/admin/jobs').then(r => {
      const jobs = Array.isArray(r.data.jobs) ? r.data.jobs : Array.isArray(r.data) ? r.data : [];
      setStats(prev => ({
        ...prev,
        jobs: jobs.length,
        pendingJobs: jobs.filter((j: any) => j.status === 'PENDING').length,
      }));
    }).catch(() => {});
    api.get('/admin/recharge-requests').then(r => {
      const reqs = Array.isArray(r.data) ? r.data : [];
      setStats(prev => ({ ...prev, pendingRecharge: reqs.filter((r: any) => r.status === 'PENDING').length }));
    }).catch(() => {});
    api.get('/admin/banners').then(r => {
      const banners = Array.isArray(r.data) ? r.data : [];
      setStats(prev => ({ ...prev, pendingBanners: banners.filter((b: any) => b.status === 'PENDING').length }));
    }).catch(() => {});
  }, []);

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#111111]">관리자 대시보드</h1>
        <p className="text-sm text-[#6B7280] mt-1">포켓알바 플랫폼 현황</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard label="전체 회원" value={stats.users} to="/admin/users" color="text-[#111111]" />
        <StatCard label="전체 공고" value={stats.jobs} to="/admin/jobs" color="text-[#111111]" />
        <StatCard label="검토 대기" value={stats.pendingJobs} to="/admin/jobs" color="text-primary-500" />
        <StatCard label="충전 요청" value={stats.pendingRecharge} to="/admin/recharge" color="text-amber-500" />
        <StatCard label="배너 검토" value={stats.pendingBanners} to="/admin/banners" color="text-purple-500" />
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { to: '/admin/jobs', icon: '📋', label: '공고 관리' },
          { to: '/admin/recharge', icon: '💳', label: '충전 요청' },
          { to: '/admin/banners', icon: '🎯', label: '배너 관리' },
          { to: '/admin/users', icon: '👥', label: '회원 관리' },
          { to: '/admin/keywords', icon: '🏷', label: '키워드 관리' },
          { to: '/admin/coupons', icon: '🎫', label: '쿠폰 관리' },
          { to: '/admin/config', icon: '⚙️', label: '시스템 설정' },
        ].map(item => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-white rounded-2xl border border-gray-100 shadow-card p-4 flex items-center gap-3 hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200"
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-sm font-semibold text-[#111111]">{item.label}</span>
          </Link>
        ))}
      </div>
    </AdminLayout>
  );
}
