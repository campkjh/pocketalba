import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import { INDUSTRIES, REGIONS, regionCities } from '../lib/jobMeta';

interface Props {
  open: boolean;
  onClose: () => void;
}

function Section({ title, icon, children, defaultOpen = true }: { title: string; icon: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-2xl px-5 py-4">
      <button className="w-full flex items-center justify-between" onClick={() => setOpen(o => !o)}>
        <span className="flex items-center gap-2 text-[17px] font-bold text-[var(--ga-red)]">
          <span aria-hidden>{icon}</span>{title}
        </span>
        <svg className={`w-5 h-5 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-3">{children}</div>}
    </div>
  );
}

function MenuLink({ to, label, count }: { to: string; label: string; count?: number }) {
  return (
    <Link to={to} className="flex items-center gap-1.5 py-1.5 text-[15px] text-[#333] hover:text-[var(--ga-red)]">
      <span className="text-[10px] text-gray-400">▸</span>
      <span>{label}</span>
      {count != null && count > 0 && <span className="text-xs text-gray-400">{count}</span>}
    </Link>
  );
}

function QuickIcon({ to, emoji, label, badge }: { to: string; emoji: string; label: string; badge?: number }) {
  return (
    <Link to={to} className="flex items-center gap-3 py-2">
      <span className="relative w-12 h-12 rounded-2xl bg-[#F3F4F6] flex items-center justify-center text-2xl">
        {emoji}
        {badge != null && badge > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--ga-red)] text-white text-[10px] font-bold flex items-center justify-center">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </span>
      <span className="text-[15px] text-[#333]">{label}</span>
    </Link>
  );
}

function LoginBox({ onDone }: { onDone: () => void }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await login(email.trim(), password);
      onDone();
    } catch (e: any) {
      setErr(e?.response?.data?.error || '로그인에 실패했어요');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl px-5 py-6">
      <p className="text-center text-[17px] leading-relaxed text-[#333] mb-5">
        포켓알바에 <b className="text-[var(--ga-red)]">로그인</b>하고<br />다양한 정보를 확인해보세요.
      </p>
      <label className="flex items-center border border-gray-200 rounded-xl h-[52px] mb-2.5 focus-within:border-[var(--ga-red)]">
        <span className="w-12 flex justify-center text-gray-500" aria-hidden>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
        </span>
        <input className="flex-1 h-full pr-3 border-l border-gray-200 pl-3 text-base outline-none bg-transparent" type="email" autoComplete="email" placeholder="이메일" value={email} onChange={e => setEmail(e.target.value)} required />
      </label>
      <label className="flex items-center border border-gray-200 rounded-xl h-[52px] mb-3 focus-within:border-[var(--ga-red)]">
        <span className="w-12 flex justify-center text-gray-500" aria-hidden>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z" /><circle cx="12" cy="11" r="1.5" /></svg>
        </span>
        <input className="flex-1 h-full pr-3 border-l border-gray-200 pl-3 text-base outline-none bg-transparent" type="password" autoComplete="current-password" placeholder="비밀번호" value={password} onChange={e => setPassword(e.target.value)} required />
      </label>
      {err && <p className="text-sm text-[var(--ga-red)] mb-2">{err}</p>}
      <div className="flex gap-2.5">
        <Link to="/register" className="flex-[0_0_38%] h-12 rounded-xl border border-gray-300 flex items-center justify-center text-[15px] font-semibold text-[#333]">회원가입</Link>
        <button disabled={busy} className="flex-1 h-12 rounded-xl bg-[var(--ga-red)] text-white text-[15px] font-semibold disabled:opacity-60">
          {busy ? '로그인 중…' : '로그인'}
        </button>
      </div>
    </form>
  );
}

export default function SiteDrawer({ open, onClose }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!open) return;
    api.get('/jobs/regions').then(r => {
      const byCity: Record<string, number> = {};
      for (const row of r.data as { city: string; count: number }[]) byCity[row.city] = row.count;
      const out: Record<string, number> = {};
      for (const reg of REGIONS) {
        out[reg.name] = Object.entries(byCity)
          .filter(([c]) => regionCities(reg.name).some(n => c.includes(n)))
          .reduce((a, [, n]) => a + n, 0);
      }
      setCounts(out);
    }).catch(() => {});
    if (user) api.get('/notifications').then(r => setUnread(r.data.unreadCount ?? 0)).catch(() => {});
  }, [open, user]);

  // 열려 있을 때 뒤 화면 스크롤 막기
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  function handleLogout() {
    logout();
    onClose();
    navigate('/');
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[90] bg-black/40"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed top-0 right-0 bottom-0 z-[91] w-full max-w-[420px] bg-[var(--ga-bg)] overflow-y-auto overscroll-contain"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.22 }}
            role="dialog" aria-label="메뉴"
          >
            <div className="flex items-center justify-between px-5 pt-5 pb-3">
              <Link to="/" onClick={onClose} className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center" aria-label="홈">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3l9-8z" /></svg>
              </Link>
              <button onClick={onClose} className="w-10 h-10 flex items-center justify-center" aria-label="닫기">
                <svg className="w-7 h-7 text-[#333]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>

            <div className="px-5 pb-10 space-y-4">
              {!user ? (
                <LoginBox onDone={onClose} />
              ) : (
                <div className="bg-white rounded-2xl px-5 py-5 flex items-center justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400 mb-0.5">
                      {user.role === 'ADMIN' ? '관리자' : user.role === 'BUSINESS' ? '사업자 회원' : '일반 회원'}
                    </p>
                    <p className="text-[17px] font-bold text-[#222] truncate">{user.businessProfile?.businessName || user.email}</p>
                  </div>
                  <button onClick={handleLogout} className="flex-shrink-0 h-9 px-3 rounded-lg bg-[#F3F4F6] text-sm text-[#555]">로그아웃</button>
                </div>
              )}

              <div className="bg-white rounded-2xl px-5 py-3 grid grid-cols-2 gap-x-2">
                <QuickIcon to="/notifications" emoji="🔔" label="알림" badge={unread} />
                <QuickIcon to="/my/scraps" emoji="📌" label="스크랩" />
                {user?.role === 'BUSINESS' ? (
                  <QuickIcon to="/business/dashboard" emoji="🗂️" label="내 공고관리" />
                ) : user?.role === 'ADMIN' ? (
                  <QuickIcon to="/admin" emoji="🛠️" label="관리자" />
                ) : (
                  <QuickIcon to="/my/applications" emoji="📝" label="지원현황" />
                )}
                <QuickIcon to="/my" emoji="👤" label="마이페이지" />
                <QuickIcon to="/notices" emoji="📢" label="공지사항" />
              </div>

              <Section title="지역카테고리" icon="📍">
                {REGIONS.map(r => (
                  <MenuLink key={r.slug} to={`/region/${r.slug}`} label={`${r.name}알바`} count={counts[r.name]} />
                ))}
              </Section>

              <Section title="업종카테고리" icon="🏷️" defaultOpen={false}>
                {INDUSTRIES.filter(i => i.value).map(i => (
                  <MenuLink key={i.value} to={`/?industry=${i.value}`} label={i.label} />
                ))}
              </Section>

              <Section title="게시판" icon="💬">
                <MenuLink to="/community" label="커뮤니티" />
                <MenuLink to="/shorts" label="꿀템공유" />
                <MenuLink to="/map" label="지도로 보기" />
                <MenuLink to="/notices" label="공지사항" />
              </Section>

              {user?.role !== 'BUSINESS' && (
                <Link to="/register/business" className="block bg-white rounded-2xl px-5 py-4 text-center text-[15px] font-semibold text-[var(--ga-red)]">
                  사장님이신가요? 공고 등록하기 →
                </Link>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
