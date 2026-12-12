// 앱 틀: 가운데 480 칸 + 홈 머리(로고·쿠폰·예약·고객 구분) + 하단 5탭
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  IconCalendarCheck, IconChevronDown, IconCompass, IconCompassFill, IconCoupon, IconHome, IconHomeFill,
  IconSearch, IconSearchBold, IconTalk, IconTalkFill, IconUser, IconUserFill, LogoMark,
} from './icons';
import { useGender } from './lib';

const NO_TABBAR = [/^\/shops\//, /^\/reserve\//, /^\/business/, /^\/login/, /^\/register/, /^\/my\/reviews\/write/, /^\/talk\/write/];

export function HomeHeader() {
  const [gender, setGender] = useGender();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('click', on);
    return () => document.removeEventListener('click', on);
  }, []);
  return (
    <header className="sticky top-0 z-40 bg-white h-[56px] px-4 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-1.5" aria-label="포켓알바 홈">
        <LogoMark size={26} />
        <span className="text-[20px] font-extrabold tracking-[-0.04em] text-[var(--pa-red)]">포켓알바</span>
      </Link>
      <div className="flex items-center gap-3">
        <Link to="/my/coupons" aria-label="쿠폰함" className="text-[#333]"><IconCoupon size={24} /></Link>
        <Link to="/my/reservations" aria-label="예약내역" className="text-[#333]"><IconCalendarCheck size={24} /></Link>
        <div ref={ref} className="relative">
          <button onClick={() => setOpen(o => !o)} className="flex items-center gap-0.5 text-[14px] text-[#333]">
            {gender === 'FEMALE' ? '여성고객' : '남성고객'}<IconChevronDown size={16} />
          </button>
          {open && (
            <div className="absolute right-0 top-8 w-[120px] bg-white rounded-xl shadow-[0_8px_24px_rgba(0,0,0,.14)] border border-[#EEF0F3] py-1.5 z-50">
              {(['MALE', 'FEMALE'] as const).map(g => (
                <button key={g} onClick={() => { setGender(g); setOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-[14px] ${gender === g ? 'text-[var(--pa-red)] font-semibold' : 'text-[#333]'}`}>
                  {g === 'MALE' ? '남성고객' : '여성고객'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function Tab({ to, label, icon, iconOn, end, badge }: { to: string; label: string; icon: ReactNode; iconOn: ReactNode; end?: boolean; badge?: boolean }) {
  return (
    <NavLink to={to} end={end} className="flex-1 flex flex-col items-center justify-center gap-0.5 pt-1.5">
      {({ isActive }) => (
        <>
          <span className={`relative ${isActive ? 'text-[#111]' : 'text-[#555]'}`}>
            {isActive ? iconOn : icon}
            {badge && <span className="absolute -top-1 -right-1.5 w-[14px] h-[14px] rounded-full bg-[var(--pa-red)] text-white text-[8px] font-bold flex items-center justify-center">N</span>}
          </span>
          <span className={`text-[11px] ${isActive ? 'text-[#111] font-semibold' : 'text-[#555]'}`}>{label}</span>
        </>
      )}
    </NavLink>
  );
}

export function TabBar() {
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-white border-t border-[#EEF0F3] h-[calc(60px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] flex">
      <Tab to="/" end label="홈" icon={<IconHome size={25} />} iconOn={<IconHomeFill size={25} />} />
      <Tab to="/nearby" label="내주변" icon={<IconCompass size={25} />} iconOn={<IconCompassFill size={25} />} />
      <Tab to="/search" label="검색" icon={<IconSearch size={25} />} iconOn={<IconSearchBold size={25} />} />
      <Tab to="/talk" label="톡" icon={<IconTalk size={25} />} iconOn={<IconTalkFill size={25} />} badge />
      <Tab to="/my" label="MY" icon={<IconUser size={25} />} iconOn={<IconUserFill size={25} />} />
    </nav>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  // 아래 탭은 ONE LINE 틀(OlShell)로 옮김 → 여기선 안 보임
  const showTabs = false && !NO_TABBAR.some(r => r.test(pathname));
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="pa-app min-h-screen bg-[#E9EBEF]">
      <div className={`relative mx-auto w-full max-w-[480px] min-h-screen bg-white ${showTabs ? 'pb-[calc(64px+env(safe-area-inset-bottom))]' : ''}`}>
        {children}
      </div>
      {showTabs && <TabBar />}
    </div>
  );
}
