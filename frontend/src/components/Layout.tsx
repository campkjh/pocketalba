import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../lib/api';
import BottomNavigation from './BottomNavigation';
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

export default function Layout({ children }: { children: import('react').ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchQ, setSearchQ] = useState('');

  const isShorts = location.pathname === '/shorts';
  const isHome = location.pathname === '/';

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQ.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQ.trim())}`);
      setSearchQ('');
    }
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    api.get('/notifications').then(r => setUnread(r.data.unreadCount)).catch(() => {});
  }, [user]);

  function handleLogout() { logout(); navigate('/'); }

  const navLinks = [
    { to: '/jobs', label: '구인공고' },
    { to: '/search', label: '검색' },
    { to: '/shorts', label: '꿀템공유' },
    { to: '/map', label: '지도' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Navbar */}
      <header className={`bg-white sticky top-0 z-50 transition-shadow duration-200 ${scrolled ? 'shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'border-b border-gray-100'}`}>

        {/* ── Desktop: single row ── */}
        <div className="hidden md:flex max-w-[1000px] mx-auto px-4 py-3 items-center gap-4">
          <Link to="/" className="flex items-center flex-shrink-0">
            <Logo className="text-black h-6 w-auto" />
          </Link>

          {/* Search bar — center, takes most space */}
          <form onSubmit={handleSearch} className="flex-1">
            <div className="flex items-center bg-[#F9F9F9] rounded-lg px-3 h-[48px] focus-within:ring-2 focus-within:ring-primary-200 transition-all">
              <input
                className="flex-1 text-base text-[#111111] outline-none placeholder:text-[#D9D9D9] bg-transparent min-w-0"
                placeholder="업종 지역 키워드로 검색해주세요!"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
              />
              <button type="submit" className="flex-shrink-0 ml-2">
                <svg className="w-5 h-5 text-[#E0E0E0]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </button>
            </div>
          </form>

          {/* Right: auth buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {!user ? (
              <>
                <Link to="/login" className="text-sm text-[#6B7280] hover:text-[#111111] font-medium px-3 py-1.5">로그인</Link>
                <Link to="/register" className="inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#6067D2] hover:bg-[#4f56b8] transition-colors">회원가입</Link>
              </>
            ) : user.role === 'ADMIN' ? (
              <>
                <Link to="/admin" className="text-sm font-medium text-[#6B7280] hover:text-primary-500 px-3 py-1.5 rounded-lg hover:bg-gray-100">관리자</Link>
                <button onClick={handleLogout} className="btn-ghost !text-sm">로그아웃</button>
              </>
            ) : user.role === 'BUSINESS' ? (
              <>
                <Link to="/business/dashboard" className="text-sm font-medium text-[#6B7280] hover:text-primary-500 px-3 py-1.5 rounded-lg hover:bg-gray-100">대시보드</Link>
                <Link to="/notifications" className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
                  <svg className="w-5 h-5 text-[#6B7280]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                  </svg>
                  <AnimatePresence>
                    {unread > 0 && (
                      <motion.span
                        initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                        className="absolute top-1 right-1 bg-red-500 text-white text-[9px] rounded-full min-w-[16px] h-4 flex items-center justify-center px-0.5 font-bold"
                      >
                        {unread > 99 ? '99+' : unread}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>
                <button onClick={handleLogout} className="btn-ghost !text-sm">로그아웃</button>
              </>
            ) : (
              <>
                <Link to="/my/applications" className="text-sm font-medium text-[#6B7280] hover:text-primary-500 px-3 py-1.5 rounded-lg hover:bg-gray-100">지원현황</Link>
                <button onClick={handleLogout} className="btn-ghost !text-sm">로그아웃</button>
              </>
            )}
            {/* Hamburger desktop */}
            <button className="p-2 rounded-lg hover:bg-gray-100" onClick={() => setMobileMenuOpen(p => !p)}>
              <svg className="w-6 h-6 text-[#1E1E1E]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6h16M4 12h16M4 18h16"/>
              </svg>
            </button>
          </div>
        </div>

        {/* ── Mobile: two rows ── */}
        <div className="md:hidden">
          {/* Row 1: logo + auth + hamburger */}
          <div className="flex items-center justify-between px-4 py-3">
            <Link to="/" className="flex items-center">
              <Logo className="text-black h-6 w-auto" />
            </Link>
            <div className="flex items-center gap-2">
              {!user ? (
                <Link to="/register" className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#6067D2] hover:bg-[#4f56b8] transition-colors">회원가입</Link>
              ) : user.role === 'BUSINESS' ? (
                <Link to="/notifications" className="relative p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                  <svg className="w-5 h-5 text-[#6B7280]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                  </svg>
                  <AnimatePresence>
                    {unread > 0 && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                        className="absolute top-0.5 right-0.5 bg-red-500 text-white text-[9px] rounded-full min-w-[14px] h-3.5 flex items-center justify-center px-0.5 font-bold">
                        {unread > 99 ? '99+' : unread}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Link>
              ) : null}
              {!isShorts && (
                <button className="p-2 rounded-lg hover:bg-gray-100" onClick={() => setMobileMenuOpen(p => !p)}>
                  <svg className="w-6 h-6 text-[#1E1E1E]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    {mobileMenuOpen ? <path d="M6 18L18 6M6 6l12 12"/> : <path d="M4 6h16M4 12h16M4 18h16"/>}
                  </svg>
                </button>
              )}
            </div>
          </div>
          {/* Row 2: search bar full width */}
          <form onSubmit={handleSearch} className="px-4 pb-3">
            <div className="flex items-center bg-[#F9F9F9] rounded-lg px-3 h-[48px]">
              <input
                className="flex-1 text-base text-[#111111] outline-none placeholder:text-[#D9D9D9] bg-transparent min-w-0"
                placeholder="업종 지역 키워드로 검색해주세요!"
                value={searchQ}
                onChange={e => setSearchQ(e.target.value)}
              />
              <button type="submit" className="flex-shrink-0 ml-2">
                <svg className="w-5 h-5 text-[#E0E0E0]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
              </button>
            </div>
          </form>
        </div>

        {/* Slide-down menu (both mobile & desktop) */}
        <AnimatePresence>
          {mobileMenuOpen && !isShorts && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.15 }}
              className="border-t border-gray-100 bg-white overflow-hidden"
            >
              <div className="max-w-[1200px] mx-auto px-4 py-3 space-y-1">
                {navLinks.map(n => (
                  <Link key={n.to} to={n.to}
                    className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${location.pathname.startsWith(n.to) ? 'text-primary-500 bg-primary-50' : 'text-[#111111] hover:bg-gray-50'}`}>
                    {n.label}
                  </Link>
                ))}
                {!user && <Link to="/login" className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#111111] hover:bg-gray-50">로그인</Link>}
                {user?.role === 'BUSINESS' && <Link to="/business/dashboard" className="block px-3 py-2.5 rounded-xl text-sm font-medium text-[#111111] hover:bg-gray-50">대시보드</Link>}
                {user && <button onClick={handleLogout} className="block w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#6B7280] hover:bg-gray-50">로그아웃</button>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main content — Shorts gets full-bleed, Home gets full-width, others get padded container */}
      {isShorts ? (
        <div className="flex-1 overflow-hidden relative">
          {children}
        </div>
      ) : isHome ? (
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="flex-1 w-full bg-white"
        >
          {children}
        </motion.main>
      ) : (
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="flex-1 max-w-[1200px] mx-auto w-full px-4 py-6 pb-24 md:pb-8 bg-white"
        >
          {children}
        </motion.main>
      )}

      {/* Footer — desktop only */}
      <footer className="hidden md:block bg-white border-t border-gray-100 py-10 mt-auto">
        <div className="max-w-[1000px] mx-auto px-4">
          <div className="flex flex-row items-start justify-between gap-8">
            {/* Left: Logo + links + copyright */}
            <div className="flex flex-col items-start gap-4">
              <Logo className="text-black h-6 w-auto" />
              <div className="flex items-center gap-5 text-xs text-[#999999]">
                <a href="#" className="hover:text-gray-700 transition-colors">이용약관</a>
                <a href="#" className="hover:text-gray-700 transition-colors">개인정보처리방침</a>
                <a href="#" className="hover:text-gray-700 transition-colors">취소 및 환불 정책</a>
                <a href="#" className="hover:text-gray-700 transition-colors">고객지원</a>
              </div>
              <p className="text-xs text-[#BBBBBB]">© mylittlealba All rights reserved.</p>
            </div>
            {/* Right: 채팅상담 + 은행계좌 */}
            <div className="flex flex-col gap-2 flex-shrink-0 w-[240px]">
              {/* 채팅상담 버튼 */}
              <a href="#" className="flex items-center gap-2.5 w-full h-[44px] bg-[#F6F6F6] rounded-xl px-3 hover:bg-gray-200 transition-colors mb-1">
                <div className="w-7 h-7 rounded-full bg-[#572DFF] flex items-center justify-center flex-shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M20 2H4C2.9 2 2 2.9 2 4V22L6 18H20C21.1 18 22 17.1 22 16V4C22 2.9 21.1 2 20 2Z" fill="white"/>
                    <circle cx="8" cy="11" r="1.5" fill="#572DFF"/>
                    <circle cx="12" cy="11" r="1.5" fill="#572DFF"/>
                    <circle cx="16" cy="11" r="1.5" fill="#572DFF"/>
                  </svg>
                </div>
                <span className="text-sm font-semibold text-[#2C2C2C]">채팅상담</span>
              </a>
              {/* 은행계좌 */}
              <div className="border border-gray-100 rounded-xl px-3 py-0.5 divide-y divide-gray-50">
                {BANK_ACCOUNTS.map(b => <BankRow key={b.name} {...b} />)}
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <BottomNavigation />
    </div>
  );
}
