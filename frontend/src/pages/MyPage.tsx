import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'framer-motion';

const LEVEL_COLOR: Record<string, string> = {
  BRONZE: 'from-amber-600 to-amber-400',
  SILVER: 'from-gray-400 to-gray-300',
  GOLD: 'from-yellow-500 to-yellow-300',
  PLATINUM: 'from-cyan-500 to-cyan-300',
  DIAMOND: 'from-primary-500 to-primary-300',
};

export default function MyPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="max-w-sm mx-auto mt-16 text-center">
        <div className="text-6xl mb-4">🔐</div>
        <h2 className="text-xl font-bold text-[#111111] mb-2">로그인이 필요해요</h2>
        <p className="text-sm text-[#6B7280] mb-6">마이페이지를 이용하려면 로그인하세요</p>
        <Link to="/login" className="btn-primary w-full justify-center">로그인하기</Link>
      </div>
    );
  }

  function handleLogout() { logout(); navigate('/'); }

  const roleLabel = user.role === 'ADMIN' ? '관리자' : user.role === 'BUSINESS' ? '사업자' : '일반 회원';
  const roleColor = user.role === 'ADMIN' ? 'badge-red' : user.role === 'BUSINESS' ? 'badge-blue' : 'badge-gray';

  // Business-specific menus
  const businessMenus = [
    { to: '/business/dashboard', label: '사업자 대시보드', icon: '📊' },
    { to: '/business/jobs/new', label: '공고 등록', icon: '📝' },
    { to: '/business/banners', label: '배너 광고', icon: '🎯' },
    { to: '/business/shorts/new', label: '꿀템 등록', icon: '🔥' },
    { to: '/business/map', label: '지도 노출', icon: '🗺️' },
  ];

  // User-specific menus
  const userMenus = [
    { to: '/my/applications', label: '지원 현황', icon: '📋' },
    { to: '/notifications', label: '알림 / 쪽지', icon: '🔔' },
  ];

  // Common menus
  const commonMenus = [
    { to: '/jobs', label: '구인공고 보기', icon: '💼' },
    { to: '/shorts', label: '꿀템공유', icon: '🔥' },
    { to: '/map', label: '지도 보기', icon: '📍' },
  ];

  const menus = user.role === 'BUSINESS' ? businessMenus : userMenus;

  return (
    <div className="max-w-lg mx-auto space-y-4">
      {/* Profile card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${LEVEL_COLOR[user.businessProfile?.level ?? 'BRONZE'] ?? 'from-primary-500 to-primary-300'} flex items-center justify-center text-white text-2xl font-black shadow-sm`}>
            {user.email[0].toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <p className="font-bold text-[#111111] truncate">
                {user.businessProfile?.businessName || user.email}
              </p>
              <span className={roleColor + ' badge'}>{roleLabel}</span>
            </div>
            <p className="text-xs text-[#9CA3AF] truncate">{user.email}</p>
            {user.businessProfile?.level && (
              <p className="text-xs text-primary-500 font-semibold mt-0.5">{user.businessProfile.level} 등급</p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Role-specific menus */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card p-0 overflow-hidden"
      >
        {menus.map((item, i) => (
          <Link
            key={item.to}
            to={item.to}
            className={`flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors ${i !== 0 ? 'border-t border-gray-50' : ''}`}
          >
            <span className="text-xl w-7 text-center">{item.icon}</span>
            <span className="flex-1 text-sm font-medium text-[#111111]">{item.label}</span>
            <svg className="w-4 h-4 text-[#9CA3AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
            </svg>
          </Link>
        ))}
      </motion.div>

      {/* Common menus */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-0 overflow-hidden"
      >
        {commonMenus.map((item, i) => (
          <Link
            key={item.to}
            to={item.to}
            className={`flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors ${i !== 0 ? 'border-t border-gray-50' : ''}`}
          >
            <span className="text-xl w-7 text-center">{item.icon}</span>
            <span className="flex-1 text-sm font-medium text-[#111111]">{item.label}</span>
            <svg className="w-4 h-4 text-[#9CA3AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
            </svg>
          </Link>
        ))}
      </motion.div>

      {/* Admin link */}
      {user.role === 'ADMIN' && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Link to="/admin" className="card flex items-center gap-3 p-5 hover:bg-gray-50 transition-colors">
            <span className="text-xl">⚙️</span>
            <span className="flex-1 text-sm font-medium text-[#111111]">관리자 패널</span>
            <svg className="w-4 h-4 text-[#9CA3AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
            </svg>
          </Link>
        </motion.div>
      )}

      {/* Logout */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <button
          onClick={handleLogout}
          className="w-full card flex items-center gap-3 p-5 hover:bg-red-50 transition-colors text-left"
        >
          <span className="text-xl">👋</span>
          <span className="flex-1 text-sm font-medium text-red-500">로그아웃</span>
        </button>
      </motion.div>
    </div>
  );
}
