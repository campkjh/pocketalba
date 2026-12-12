import { Link, useLocation } from 'react-router-dom';

const NAV = [
  { to: '/admin', label: '대시보드', icon: '📊', exact: true },
  { to: '/admin/membership', label: '멤버십 신청', icon: '👑' },
  { to: '/admin/shops', label: '샵 관리', icon: '💆' },
  { to: '/admin/jobs', label: '공고 관리', icon: '📋' },
  { to: '/admin/banners', label: '배너 관리', icon: '🎯' },
  { to: '/admin/users', label: '회원 관리', icon: '👥' },
  { to: '/admin/recharge', label: '충전 요청', icon: '💳' },
  { to: '/admin/keywords', label: '키워드 관리', icon: '🏷' },
  { to: '/admin/coupons', label: '쿠폰 관리', icon: '🎫' },
  { to: '/admin/notices', label: '공지사항', icon: '📢' },
  { to: '/admin/shorts', label: '꿀템 관리', icon: '🔥' },
  { to: '/admin/config', label: '시스템 설정', icon: '⚙️' },
];

export default function AdminLayout({ children }: { children: import('react').ReactNode }) {
  const { pathname } = useLocation();

  function isActive(n: typeof NAV[0]) {
    return n.exact ? pathname === n.to : pathname.startsWith(n.to);
  }

  return (
    <div className="flex gap-6 items-start">
      <aside className="w-52 flex-shrink-0 sticky top-[76px]">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-2">
          <p className="text-[10px] font-bold text-[#9CA3AF] uppercase tracking-widest px-3 py-2">관리자 메뉴</p>
          <nav className="space-y-0.5">
            {NAV.map(n => (
              <Link
                key={n.to}
                to={n.to}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive(n)
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-[#6B7280] hover:bg-gray-50 hover:text-[#111111]'
                }`}
              >
                <span className="text-base">{n.icon}</span>
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
