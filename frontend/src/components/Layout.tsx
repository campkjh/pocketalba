import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import api from '../lib/api';
import SiteDrawer from './SiteDrawer';
import Logo from './Logo';

const BANK_ACCOUNTS = [
  { icon: '/icons/bank-kb.svg', name: '국민', holder: '최건우', number: '123-12-133190' },
  { icon: '/icons/bank-shinhan.svg', name: '신한', holder: '최건우', number: '123-12-133190' },
  { icon: '/icons/bank-nh.svg', name: '농협', holder: '최건우', number: '123-12-133190' },
  { icon: '/icons/bank-kakao.svg', name: '카카오뱅크', holder: '최건우', number: '123-12-133190' },
];

function BankRow({ icon, name, holder, number }: { icon: string; name: string; holder: string; number: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(number).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }
  return (
    <div className="flex items-center gap-2.5 py-2.5">
      <img src={icon} alt={name} className="w-7 h-7 rounded-lg flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <span className="text-xs font-semibold text-[#444]">{name}</span>
        <span className="text-xs text-[#9CA3AF] ml-1.5">{holder}</span>
        <span className="text-xs text-[#444] ml-1.5">{number}</span>
      </div>
      <button
        onClick={copy}
        className={`text-[10px] font-semibold px-2 py-1 rounded-lg transition-colors flex-shrink-0 ${copied ? 'bg-green-100 text-green-600' : 'bg-[#F6F6F6] text-[#6B7280] hover:bg-gray-200'}`}
      >
        {copied ? '복사됨' : '복사'}
      </button>
    </div>
  );
}

// 좁은 회색 판(구인 목록·상세)으로 보여줄 경로
function isNarrowPage(path: string) {
  return path === '/' || path.startsWith('/region/') || path.startsWith('/jobs') || path === '/my/scraps';
}

export default function Layout({ children }: { children: import('react').ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [visitors, setVisitors] = useState<number | null>(null);

  const isShorts = location.pathname === '/shorts';
  const narrow = isNarrowPage(location.pathname);

  useEffect(() => { setDrawerOpen(false); }, [location.pathname, location.search]);

  // 오늘 방문자: 탭(세션)당 1번만 올림
  useEffect(() => {
    let counted = false;
    try { counted = sessionStorage.getItem('pa_visit') === '1'; } catch { /* 저장소 막힘 */ }
    const req = counted ? api.get('/visits') : api.post('/visits');
    req.then(r => {
      setVisitors(r.data.today);
      try { sessionStorage.setItem('pa_visit', '1'); } catch { /* 무시 */ }
    }).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ga-bg)]">
      {/* 맨 위 줄: 방문자 + 계정 버튼 (PC) */}
      {!isShorts && (
        <div className="hidden md:block bg-white">
          <div className="max-w-[1000px] mx-auto px-4 h-[52px] flex items-center justify-between">
            <p className="text-sm text-[#555]">
              오늘방문자 {visitors != null && <b className="text-[var(--ga-red)]">({visitors.toLocaleString()}명)</b>}
            </p>
            <div className="flex items-center gap-1.5">
              {!user ? (
                <>
                  <button onClick={() => setDrawerOpen(true)} className="h-9 px-4 rounded-lg bg-[var(--ga-red)] text-white text-sm font-semibold">로그인</button>
                  <Link to="/register" className="h-9 px-4 rounded-lg bg-[#E5E7EB] text-[#333] text-sm font-semibold flex items-center">회원가입</Link>
                </>
              ) : user.role === 'ADMIN' ? (
                <Link to="/admin" className="h-9 px-4 rounded-lg bg-[#E5E7EB] text-[#333] text-sm font-semibold flex items-center">관리자</Link>
              ) : user.role === 'BUSINESS' ? (
                <Link to="/business/dashboard" className="h-9 px-4 rounded-lg bg-[#E5E7EB] text-[#333] text-sm font-semibold flex items-center">내 공고관리</Link>
              ) : (
                <Link to="/my/applications" className="h-9 px-4 rounded-lg bg-[#E5E7EB] text-[#333] text-sm font-semibold flex items-center">지원현황</Link>
              )}
              {user?.role !== 'BUSINESS' && (
                <Link to="/register/business" className="h-9 px-4 rounded-lg bg-[var(--ga-red)] text-white text-sm font-semibold flex items-center">공고등록</Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 머리: 로고 + 햄버거, 아래 빨간 줄 */}
      <header className="sticky top-0 z-50 bg-white border-b-[4px] border-[var(--ga-red)]">
        <div className="max-w-[1000px] mx-auto px-4 h-[60px] flex items-center justify-between">
          <Link to="/" className="flex items-center" aria-label="포켓알바 홈">
            <Logo className="h-7 w-auto" />
          </Link>
          <button onClick={() => setDrawerOpen(true)} className="w-11 h-11 -mr-2 flex items-center justify-center" aria-label="메뉴 열기">
            <svg className="w-8 h-8 text-[#BDBDBD]" viewBox="0 0 24 24" fill="currentColor">
              <rect x="3" y="5" width="18" height="2.6" rx="1.3" /><rect x="3" y="10.7" width="18" height="2.6" rx="1.3" /><rect x="3" y="16.4" width="18" height="2.6" rx="1.3" />
            </svg>
          </button>
        </div>
      </header>

      <SiteDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      {isShorts ? (
        <div className="flex-1 overflow-hidden relative">{children}</div>
      ) : (
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className={narrow
            ? 'flex-1 w-full max-w-[760px] mx-auto px-4 py-5 pb-16'
            : 'flex-1 w-full max-w-[1200px] mx-auto px-4 py-6 pb-16'}
        >
          {narrow ? children : <div className="bg-white rounded-2xl p-4 md:p-6">{children}</div>}
        </motion.main>
      )}

      {!isShorts && (
        <footer className="bg-white border-t border-gray-200 py-8 mt-auto">
          <div className="max-w-[1000px] mx-auto px-4 flex flex-col md:flex-row md:items-start md:justify-between gap-6">
            <div className="flex flex-col items-start gap-3">
              <Logo className="h-6 w-auto" />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#999]">
                <Link to="/notices" className="hover:text-gray-700">공지사항</Link>
                <Link to="/community" className="hover:text-gray-700">커뮤니티</Link>
                <Link to="/register/business" className="hover:text-gray-700">공고등록 안내</Link>
              </div>
              <p className="text-xs text-[#999] leading-relaxed">
                포켓알바에 올라온 공고는 업체가 직접 등록한 내용이에요. 내용이 다르거나 불법이 의심되면 고객센터로 알려주세요.
              </p>
              <p className="text-xs text-[#BBB]">© pocketalba All rights reserved.</p>
            </div>
            <div className="hidden md:block border border-gray-100 rounded-xl px-3 py-0.5 divide-y divide-gray-50 w-[260px]">
              {BANK_ACCOUNTS.map(b => <BankRow key={b.name} {...b} />)}
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
