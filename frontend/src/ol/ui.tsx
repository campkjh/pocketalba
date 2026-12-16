// 밤의천하(BAMCHEONHA) 공통: 앱 틀(머리·하단 4탭)·성인 확인·버튼·칩·별점·시트
import { createContext, useContext, useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import * as Ic from './icons';
import { inOnelineApp, inOnelineFrame, postFrameTabs, postInAppTabs } from './inapp';
import './theme.css';

export const IMG = (name: string) => `/ol/${name}`;
export const wonKo = (n: number) => {
  if (n >= 100_000_000) { const e = n / 100_000_000; return `${Number.isInteger(e) ? e : e.toFixed(1)}억`; }
  if (n >= 10_000) return `${(n / 10_000).toLocaleString()}만`;
  return n.toLocaleString();
};
export const errMsg = (e: unknown, fb = '잠시 후 다시 시도해 주세요') =>
  (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fb;
export const ago = (iso: string) => {
  const d = new Date(iso); const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return '방금'; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return `${d.getFullYear() % 100}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
};

// ── 성인 확인 ────────────────────────────────────────────────────────────────
// 로그인 회원: 서버 adultVerifiedAt. 손님: 이 기기에 생년월일 확인 기록(30일)
const ADULT_KEY = 'ol_adult';
export function ageOf(birth: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth);
  if (!m) return -1;
  const now = new Date();
  let a = now.getFullYear() - +m[1];
  if ((now.getMonth() + 1) * 100 + now.getDate() < +m[2] * 100 + +m[3]) a--;
  return a;
}
function guestAdult() {
  try { const t = Number(localStorage.getItem(ADULT_KEY)); return t > 0 && Date.now() - t < 30 * 864e5; } catch { return false; }
}
export function useAdult() {
  const { user } = useAuth();
  const [guest, setGuest] = useState(guestAdult);
  useEffect(() => {
    const on = () => setGuest(guestAdult());
    window.addEventListener('ol-adult', on);
    return () => window.removeEventListener('ol-adult', on);
  }, []);
  const u = user as (typeof user & { adultVerifiedAt?: string | null; oneline?: boolean }) | null;
  // 원라인 계정 = 만 19세 이상만 쓰는 앱에서 온 사람(261217 사장 "19세 인증 필요없음")
  return !!u?.adultVerifiedAt || !!u?.oneline || (!u && guest) || u?.role === 'ADMIN';
}
export async function verifyAdult(birthDate: string, loggedIn: boolean) {
  if (ageOf(birthDate) < 19) throw new Error('만 19세 이상만 이용할 수 있어요');
  if (loggedIn) await api.post('/auth/adult', { birthDate, agree: true });
  try { localStorage.setItem(ADULT_KEY, String(Date.now())); } catch { /* 무시 */ }
  window.dispatchEvent(new Event('ol-adult'));
}

export function AdultGate({ children }: { children: ReactNode }) {
  const ok = useAdult();
  const { loading } = useAuth();
  if (loading) return <div className="h-[60vh]" />;
  if (ok) return <>{children}</>;
  return <><OlHeader /><AdultScreen /></>;
}

function AdultScreen() {
  const { user, refresh } = useAuth();
  const [y, setY] = useState(''); const [m, setM] = useState(''); const [d, setD] = useState('');
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const birth = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  async function go() {
    setErr('');
    if (!/^\d{4}$/.test(y) || !m || !d) { setErr('생년월일을 모두 적어 주세요'); return; }
    if (!agree) { setErr('만 19세 이상 확인에 동의해 주세요'); return; }
    setBusy(true);
    try { await verifyAdult(birth, !!user); if (user) await refresh(); }
    catch (e) { setErr(e instanceof Error && !('response' in e) ? e.message : errMsg(e)); }
    finally { setBusy(false); }
  }
  return (
    <div className="relative min-h-[calc(100vh-130px)] overflow-hidden">
      <img src={IMG('moon.jpg')} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60" onError={e => (e.currentTarget.style.display = 'none')} />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-[#09090b]/70 to-[#09090b]" />
      <div className="relative px-6 pt-16 pb-10 ol-fade-in">
        <div className="mx-auto w-[76px] h-[76px] ol-tile-r border border-[var(--ol-gold)] flex items-center justify-center">
          <span className="ol-serif text-[30px] font-semibold ol-gold-text">19+</span>
        </div>
        <h1 className="mt-6 text-center ol-serif-kr text-[22px] font-semibold">성인 인증이 필요해요</h1>
        <p className="mt-2 text-center text-[14px] leading-relaxed text-[var(--ol-sub)]">
          이 정보는 청소년에게 유해한 정보를 포함하고 있어<br />만 19세 이상만 이용하실 수 있습니다.
        </p>
        <div className="mt-8 ol-card-gold p-5">
          <p className="text-[13px] text-[var(--ol-gold)] font-semibold">생년월일</p>
          <div className="mt-2 grid grid-cols-[1.4fr_1fr_1fr] gap-2">
            <input className="ol-input text-center" inputMode="numeric" maxLength={4} placeholder="YYYY" value={y} onChange={e => setY(e.target.value.replace(/\D/g, ''))} aria-label="태어난 해" />
            <input className="ol-input text-center" inputMode="numeric" maxLength={2} placeholder="MM" value={m} onChange={e => setM(e.target.value.replace(/\D/g, ''))} aria-label="태어난 달" />
            <input className="ol-input text-center" inputMode="numeric" maxLength={2} placeholder="DD" value={d} onChange={e => setD(e.target.value.replace(/\D/g, ''))} aria-label="태어난 날" />
          </div>
          <button onClick={() => setAgree(a => !a)} className="mt-4 flex items-center gap-2.5 text-left">
            <span className={`w-[22px] h-[22px] rounded-[4px] border flex items-center justify-center ${agree ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : 'border-[var(--ol-line)]'}`}>{agree && <Ic.Check size={16} strokeWidth={2.4} />}</span>
            <span className="text-[14px] text-[var(--ol-text)]">본인은 만 19세 이상입니다</span>
          </button>
          {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
          <button disabled={busy} onClick={go} className="mt-5 w-full h-[54px] ol-btn-gold text-[16px]">{busy ? '확인 중…' : '성인 인증하기'}</button>
        </div>
        {!user && (
          <p className="mt-6 text-center text-[13.5px] text-[var(--ol-sub)]">
            회원이신가요? <Link to="/login" className="text-[var(--ol-gold)] font-semibold underline underline-offset-4">로그인</Link>
            <span className="mx-2 text-[var(--ol-mute)]">|</span>
            <Link to="/join" className="text-[var(--ol-gold)] font-semibold underline underline-offset-4">회원가입</Link>
          </p>
        )}
      </div>
    </div>
  );
}

// ── 머리·탭 ──────────────────────────────────────────────────────────────────
export function Logo({ small }: { small?: boolean }) {
  return (
    <Link to="/" className="flex flex-col items-center leading-none" aria-label="밤의천하 홈">
      <span className={`ol-serif-kr ol-gold-text font-semibold tracking-[.2em] pl-[.2em] ${small ? 'text-[16px]' : 'text-[19px]'}`}>밤의천하</span>
      <span className="mt-[4px] ol-serif-kr text-[8.5px] tracking-[.6em] pl-[.6em] text-[var(--ol-gold)]/80">夜之天下</span>
    </Link>
  );
}

const DrawerCtx = createContext<() => void>(() => {});

export function OlHeader({ title, back, right }: { title?: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate();
  const openMenu = useContext(DrawerCtx);
  const adult = useAdult();
  return (
    <header className="sticky top-0 z-40 h-[60px] px-4 flex items-center justify-between bg-[#09090b]/92 backdrop-blur-md border-b border-[var(--ol-line2)]">
      <div className="w-[88px] flex items-center">
        {back ? (
          <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} className="-ml-1.5 p-1.5 text-[var(--ol-text)]" aria-label="뒤로"><Ic.Back size={24} /></button>
        ) : (
          <button onClick={openMenu} className="-ml-1 p-1 text-[var(--ol-gold)]" aria-label="메뉴"><Ic.Menu size={24} /></button>
        )}
      </div>
      {title ? <h1 className="ol-serif-kr text-[17px] font-semibold text-[var(--ol-text)] truncate">{title}</h1> : <Logo />}
      <div className="w-[88px] flex justify-end items-center gap-2">
        {right ?? (
          <span className={`h-[26px] px-2.5 rounded-[3px] border text-[11px] font-semibold flex items-center gap-1 ${adult ? 'border-[var(--ol-line)] text-[var(--ol-gold)]' : 'border-[#ff8a7a]/50 text-[#ffb3a8]'}`}>
            <b className="font-bold">19+</b> {adult ? '인증완료' : '성인인증'}
          </span>
        )}
      </div>
    </header>
  );
}

function Tab({ to, label, icon, end }: { to: string; label: string; icon: (on: boolean) => ReactNode; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className="relative flex-1 flex flex-col items-center justify-center gap-1 pt-1">
      {({ isActive }) => (
        <>
          <span key={String(isActive)} className={isActive ? 'text-[var(--ol-gold)] ol-nav-pop' : 'text-[#77726a]'}>{icon(isActive)}</span>
          <span className={`text-[11px] tracking-[-0.01em] ${isActive ? 'text-[var(--ol-gold)] font-semibold' : 'text-[#77726a]'}`}>{label}</span>
          {isActive && <span className="absolute bottom-[3px] w-[26px] h-[2px] rounded bg-[var(--ol-gold)]" />}
        </>
      )}
    </NavLink>
  );
}

export function OlTabBar() {
  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-[#0b0b0d]/95 backdrop-blur-md border-t border-x border-[var(--ol-line)] rounded-t-[22px] overflow-hidden h-[calc(66px+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] flex">
      <Tab to="/" end label="ViP" icon={on => (on ? <Ic.CrownFill size={24} /> : <Ic.Crown size={24} />)} />
      <Tab to="/partners" label="제휴업체" icon={() => <Ic.Layers size={24} />} />
      <Tab to="/community" label="커뮤니티" icon={() => <Ic.Chat size={24} />} />
      <Tab to="/my" label="마이페이지" icon={() => <Ic.Person size={24} />} />
    </nav>
  );
}

// 자기 아래 고정 막대(예약·문의·댓글)가 있는 상세 화면 — 원라인 앱 안이면 [‹ 원라인] 알약을 내림(그 화면 ‹ 로 돌아감)
const OWN_BAR = [/^\/partners\/[^/]+/, /^\/managers\/[^/]+/, /^\/community\/(?!write)[^/]+/];
const NO_TABS = [/^\/welcome/, /^\/partners\/[^/]+/, /^\/managers\/[^/]+/, /^\/community\/(write|[^/]+)/, /^\/join/, /^\/login/, /^\/vip\/apply/, /^\/my\/.+/];

function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!open) return null;
  const go = (to: string) => { onClose(); nav(to); };
  const items: [string, string][] = [
    ['ViP 멤버십', '/'], ['멤버십 신청', '/vip/apply/GOLD'], ['체험하기', '/vip/apply/TRIAL'], ['제휴업체', '/partners'], ['지도로 보기', '/partners?view=map'],
    ['부장 리스트', '/managers'], ['ViP 커뮤니티', '/community?board=VIP'], ['자유 커뮤니티', '/community?board=FREE'], ['마이페이지', '/my'], ['공지사항', '/notices'],
  ];
  return (
    <div className="fixed inset-0 z-[90]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60" />
      <aside className="absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-full max-w-[480px] pointer-events-none">
        <div className="pointer-events-auto h-full w-[78%] max-w-[340px] bg-[#0c0c0e] border-r border-[var(--ol-line)] p-6 ol-fade-in" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between"><Logo small /><button onClick={onClose} className="p-1 text-[var(--ol-sub)]" aria-label="닫기"><Ic.Close size={22} /></button></div>
          <div className="mt-6 ol-divider" />
          <ul className="mt-3">
            {items.map(([l, to]) => (
              <li key={to}><button onClick={() => go(to)} className="w-full py-3.5 flex items-center justify-between text-[15.5px] text-[var(--ol-text)]">{l}<Ic.Next size={16} className="text-[var(--ol-mute)]" /></button></li>
            ))}
          </ul>
          <div className="mt-4 ol-divider" />
          {user ? (
            <button onClick={() => { logout(); onClose(); nav('/'); }} className="mt-4 flex items-center gap-2 text-[14px] text-[var(--ol-sub)]"><Ic.Logout size={18} />로그아웃</button>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button onClick={() => go('/login')} className="h-[46px] ol-btn-line text-[14px]">로그인</button>
              <button onClick={() => go('/join')} className="h-[46px] ol-btn-gold text-[14px]">회원가입</button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

// 스크롤 등장(261212 '고급스러운 인터렉션'): 화면에 들어오는 섹션·목록 줄·사진 묶음이 천천히 떠오르고 사진은 살짝 당겨졌다 자리 잡음.
// 새로 그려지는 요소도 MutationObserver 로 잡음. 이미 등장 중인 조상이 있으면 중복 안 함. 움직임 줄이기 설정이면 끔.
const RV_SEL = '.ol-col section, .ol-col .ol-list > *, .ol-col figure, .ol-col blockquote, .ol-col [data-rv]';
function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(es => {
      for (const e of es) if (e.isIntersecting) { (e.target as HTMLElement).classList.add('ol-in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    const scan = () => {
      document.querySelectorAll<HTMLElement>(RV_SEL).forEach(el => {
        if (el.dataset.rvDone) return;
        el.dataset.rvDone = '1';
        if (el.parentElement?.closest('.ol-rv') || el.closest('.ol-cascade, [data-no-rv]') || getComputedStyle(el).position === 'fixed') return;
        // 목록 줄은 형제 순서대로 조금씩 늦게
        const sib = el.parentElement?.classList.contains('ol-list') ? Array.prototype.indexOf.call(el.parentElement.children, el) % 6 : 0;
        el.style.setProperty('--rv-d', `${sib * 70}ms`);
        el.classList.add('ol-rv');
        io.observe(el);
      });
    };
    scan();
    let t = 0;
    const mo = new MutationObserver(() => { cancelAnimationFrame(t); t = requestAnimationFrame(scan); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); cancelAnimationFrame(t); };
  }, [pathname]);
}

export function OlShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const showTabs = !NO_TABS.some(r => r.test(pathname));
  // 원라인 앱 안 = 아래 탭은 앱이 그림(inapp.ts) — 웹 탭바는 안 그리고 지금 탭·보일지만 알림
  const [app] = useState(inOnelineApp);
  // 서랍 메뉴가 열려 있으면 앱 탭바·알약도 내림(메뉴 아래를 가리지 않게)
  const pill = !menu && !OWN_BAR.some(r => r.test(pathname));
  useEffect(() => { if (app) postInAppTabs(pathname, showTabs && !menu, pill); else if (inOnelineFrame()) postFrameTabs(pill); }, [app, pathname, showTabs, menu, pill]);
  useEffect(() => {
    if (!app) return;
    const go = (e: Event) => { const p = (e as CustomEvent<{ path?: string }>).detail?.path; if (typeof p === 'string' && p.startsWith('/')) nav(p); };
    window.addEventListener('oneline:inapp-tab', go);
    return () => window.removeEventListener('oneline:inapp-tab', go);
  }, [app, nav]);
  useEffect(() => { window.scrollTo(0, 0); setMenu(false); }, [pathname]);
  useReveal();
  return (
    <DrawerCtx.Provider value={() => setMenu(true)}>
      <div className="ol-app min-h-screen">
        <div className={`ol-col relative mx-auto w-full max-w-[480px] min-h-screen ${app ? (showTabs ? 'pb-[calc(128px+env(safe-area-inset-bottom))]' : 'pb-[calc(64px+env(safe-area-inset-bottom))]') : showTabs ? 'pb-[calc(74px+env(safe-area-inset-bottom))]' : ''}`}>
          <div key={pathname} className="ol-page-in">{children}</div>
        </div>
        {showTabs && !app && <OlTabBar />}
        <Drawer open={menu} onClose={() => setMenu(false)} />
      </div>
    </DrawerCtx.Provider>
  );
}

// ── 작은 조각 ────────────────────────────────────────────────────────────────
export function SectionTitle({ en, ko, right }: { en?: string; ko: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between">
      <div>
        {en && <p className="ol-serif text-[12px] tracking-[.28em] text-[var(--ol-gold)]">{en}</p>}
        <h2 className="mt-1 ol-serif-kr text-[19px] font-semibold text-[var(--ol-text)]">{ko}</h2>
        <span className="ol-rule" aria-hidden="true" />
      </div>
      {right}
    </div>
  );
}

export function VipBadge({ tier = 'VIP' }: { tier?: string }) {
  return <span className="inline-flex items-center h-[18px] px-1.5 rounded-[4px] border border-[var(--ol-gold)]/60 text-[10px] font-bold tracking-wider text-[var(--ol-gold)] bg-[var(--ol-gold)]/10">{tier}</span>;
}

export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex text-[var(--ol-gold)]">
      {[1, 2, 3, 4, 5].map(i => <Ic.Star key={i} size={size} className={i <= Math.round(value) ? '' : 'opacity-25'} />)}
    </span>
  );
}

export function Chip({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick}
      aria-pressed={!!on} className="ol-chip flex-shrink-0 h-[34px] px-3.5 text-[13px]">
      {children}
    </button>
  );
}

export function Empty({ text, sub, action }: { text: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="py-16 text-center">
      <div className="mx-auto w-14 h-14 ol-tile flex items-center justify-center text-[var(--ol-gold)]"><Ic.Moon size={26} /></div>
      <p className="mt-4 text-[15px] text-[var(--ol-text)]">{text}</p>
      {sub && <p className="mt-1 text-[13px] text-[var(--ol-sub)]">{sub}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// fixed 창은 앱 뿌리(.ol-app)로 옮겨 그림 — 흐림(backdrop-filter)·transform 걸린 조상 안에 있으면 그 칸에 갇힘(261212 검색 필터 사고)
export function toAppRoot(node: ReactNode) {
  return createPortal(node, document.querySelector('.ol-app') ?? document.body);
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);
  if (!open) return null;
  return toAppRoot(
    <div className="fixed inset-0 z-[95] flex items-end justify-center px-2 pb-[max(8px,env(safe-area-inset-bottom))]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/55 ol-back-in" />
      <div className="ol-pop relative w-full max-w-[464px] max-h-[86vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="ol-pop-card px-5 pt-5 pb-5">
          {title && <h3 className="ol-serif-kr text-[18px] font-semibold">{title}</h3>}
          <div className={title ? 'mt-4' : ''}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-[13px] font-semibold text-[var(--ol-sub)] mb-2">{label}</span>
      {children}
      {hint && <span className="block mt-1.5 text-[12px] text-[var(--ol-mute)]">{hint}</span>}
    </label>
  );
}

export function Img({ src, alt, className = '' }: { src: string | null | undefined; alt: string; className?: string }) {
  return (
    <img src={src || IMG('venue-1.jpg')} alt={alt} loading="lazy" className={`object-cover bg-[#1a1a1e] ${className}`}
      onError={e => { const el = e.currentTarget; if (!el.dataset.f) { el.dataset.f = '1'; el.src = IMG('venue-1.jpg'); } }} />
  );
}

export function Steps({ steps, at }: { steps: string[]; at: number }) {
  return (
    <div className="flex items-center justify-center">
      {steps.map((s, i) => (
        <div key={s} className="flex items-center">
          <div className="flex flex-col items-center w-[74px]">
            <span className={`w-[30px] h-[30px] rounded-full flex items-center justify-center text-[13px] font-bold border ${i < at ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : i === at ? 'border-[var(--ol-gold)] text-[var(--ol-gold)]' : 'border-[var(--ol-line2)] text-[var(--ol-mute)]'}`}>
              {i < at ? <Ic.Check size={15} strokeWidth={2.4} /> : i + 1}
            </span>
            <span className={`mt-1.5 text-[12px] ${i <= at ? 'text-[var(--ol-gold)]' : 'text-[var(--ol-mute)]'}`}>{s}</span>
          </div>
          {i < steps.length - 1 && <span className={`-mt-5 w-6 h-px ${i < at ? 'bg-[var(--ol-gold)]' : 'bg-[var(--ol-line2)]'}`} />}
        </div>
      ))}
    </div>
  );
}

export function LoginNeeded({ text = '로그인이 필요해요' }: { text?: string }) {
  return (
    <Empty text={text} sub="회원만 이용할 수 있는 메뉴예요"
      action={<div className="flex justify-center gap-2"><Link to="/login" className="h-[44px] px-6 ol-btn-line text-[14px] flex items-center">로그인</Link><Link to="/join" className="h-[44px] px-6 ol-btn-gold text-[14px] flex items-center">회원가입</Link></div>} />
  );
}

// 배경 영상(Seedance 2.0 · 10초 루프) — 소리 없음·자동 재생·인라인. 영상 못 받으면 포스터 그림 그대로
export function BgVideo({ src, poster, className = '' }: { src: string; poster: string; className?: string }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return <img src={IMG(poster)} alt="" className={`object-cover ${className}`} />;
  return (
    <video className={`object-cover ${className}`} poster={IMG(poster)} autoPlay muted loop playsInline preload="metadata" aria-hidden="true"
      ref={el => { if (el) { el.muted = true; el.play?.().catch(() => {}); } }}>
      <source src={IMG(src)} type="video/mp4" />
    </video>
  );
}

// 비밀번호 칸 + 눈(보기/숨기기) — 밑줄 입력칸 오른쪽 끝에 얇은 눈 아이콘
export function PwInput({ value, onChange, placeholder, autoComplete, onEnter }: {
  value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void; placeholder?: string; autoComplete?: string; onEnter?: () => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input className="ol-input !pr-11" type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete}
        autoCapitalize="none" spellCheck={false} onKeyDown={e => e.key === 'Enter' && onEnter?.()} />
      <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'}
        className="absolute right-0 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-white/45 active:text-[var(--ol-gold)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" />
          {!show && <path d="M4 20 20 4" />}
        </svg>
      </button>
    </div>
  );
}
