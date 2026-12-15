// 밤의천하 어드민 공통: 왼쪽 메뉴(PC)·위 탭(폰) 틀 · 표 · 배지 · 단추 · 가운데 편집 창
import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';
import api from '../../lib/api';
import { toast } from '../../lib/toast';
import { errMsg } from '../ui';
import * as Ic from '../icons';

export const NAV = [
  { to: '/admin', label: '현황', icon: Ic.Grid, exact: true },
  { to: '/admin/membership', label: '멤버십 신청', icon: Ic.Gem },
  { to: '/admin/members', label: '회원', icon: Ic.Person },
  { to: '/admin/partners', label: '제휴업장', icon: Ic.Store },
  { to: '/admin/managers', label: '부장', icon: Ic.Tuxedo },
  { to: '/admin/community', label: '커뮤니티', icon: Ic.Chat },
  { to: '/admin/reservations', label: '예약', icon: Ic.Calendar },
  { to: '/admin/ads', label: '광고 매출', icon: Ic.Receipt },
];
export const NEW_ADMIN_PATHS = NAV.map(n => n.to);

export function AdminShell({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  const { pathname } = useLocation();
  const on = (n: typeof NAV[number]) => (n.exact ? pathname === n.to : pathname.startsWith(n.to));
  useEffect(() => { document.title = `${title} · 밤의천하 관리자`; }, [title]);
  return (
    <div className="ol-app min-h-screen">
      <div className="flex min-h-screen">
        {/* PC 왼쪽 메뉴 */}
        <aside className="hidden lg:flex w-[232px] flex-shrink-0 flex-col border-r border-white/[.07] bg-[#0b0b0d] sticky top-0 h-screen">
          <Link to="/admin" className="px-6 pt-7 pb-6 block">
            <p className="ol-serif-kr ol-gold-text text-[20px] font-semibold tracking-[.18em]">밤의천하</p>
            <p className="mt-1 text-[11px] tracking-[.32em] text-[var(--ol-mute)]">ADMIN</p>
          </Link>
          <nav className="flex-1 px-3 space-y-0.5">
            {NAV.map(n => (
              <Link key={n.to} to={n.to}
                className={`flex items-center gap-3 h-[42px] px-3 rounded-[4px] text-[14px] transition-colors ${on(n) ? 'bg-[var(--ol-gold)]/10 text-[var(--ol-gold3)]' : 'text-[var(--ol-sub)] hover:bg-white/[.04] hover:text-[var(--ol-text)]'}`}>
                <n.icon size={18} className={on(n) ? 'text-[var(--ol-gold)]' : 'opacity-70'} />{n.label}
              </Link>
            ))}
          </nav>
          <div className="px-3 pb-6 space-y-0.5 text-[13px]">
            <Link to="/admin/notices" className="flex items-center gap-3 h-[38px] px-3 text-[var(--ol-mute)] hover:text-[var(--ol-sub)]"><Ic.Megaphone size={16} />공지사항</Link>
            <Link to="/admin/legacy" className="flex items-center gap-3 h-[38px] px-3 text-[var(--ol-mute)] hover:text-[var(--ol-sub)]"><Ic.Layers size={16} />예전 관리 메뉴</Link>
            <Link to="/" className="flex items-center gap-3 h-[38px] px-3 text-[var(--ol-mute)] hover:text-[var(--ol-sub)]"><Ic.Back size={16} />앱으로 돌아가기</Link>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {/* 폰 위 머리 + 탭 */}
          <div className="lg:hidden sticky top-0 z-30 bg-[#09090b]/95 backdrop-blur border-b border-white/[.07] pt-[env(safe-area-inset-top)]">
            <div className="h-[52px] px-4 flex items-center justify-between">
              <Link to="/admin" className="ol-serif-kr ol-gold-text text-[16px] font-semibold tracking-[.16em]">밤의천하 <span className="text-[10px] tracking-[.3em] text-[var(--ol-mute)]">ADMIN</span></Link>
              <Link to="/" className="text-[12.5px] text-[var(--ol-sub)]">앱으로</Link>
            </div>
            <div className="ol-scroll-x flex gap-1 px-3 pb-2">
              {NAV.map(n => (
                <Link key={n.to} to={n.to} className={`flex-shrink-0 h-[32px] px-3 inline-flex items-center rounded-[4px] text-[13px] ${on(n) ? 'bg-[var(--ol-gold)]/12 text-[var(--ol-gold3)] shadow-[inset_0_0_0_1px_rgba(216,183,126,.6)]' : 'text-[var(--ol-sub)]'}`}>{n.label}</Link>
              ))}
            </div>
          </div>

          <div className="px-4 lg:px-10 py-6 lg:py-9 max-w-[1280px]">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
              <div>
                <h1 className="ol-serif-kr text-[22px] lg:text-[26px] font-semibold">{title}</h1>
                {sub && <p className="mt-1 text-[13px] text-[var(--ol-sub)]">{sub}</p>}
              </div>
              {right}
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

// 목록 불러오기(쿼리 바뀌면 다시)
export function useAdminList<T>(url: string) {
  const [rows, setRows] = useState<T[] | null>(null);
  const load = useCallback(() => {
    api.get(url).then(r => setRows(r.data)).catch(e => { setRows([]); toast.error(errMsg(e)); });
  }, [url]);
  useEffect(() => { load(); }, [load]);
  return { rows, load, setRows };
}

export async function act(p: Promise<unknown>, ok = '바꿨어요') {
  try { await p; toast.success(ok); return true; } catch (e) { toast.error(errMsg(e)); return false; }
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[4px] bg-[var(--ol-card)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.07)] ${className}`}>{children}</div>;
}

export function Stat({ label, value, sub, to, warn }: { label: string; value: ReactNode; sub?: ReactNode; to?: string; warn?: boolean }) {
  const body = (
    <Card className={`p-4 lg:p-5 h-full ${to ? 'hover:shadow-[inset_0_0_0_1px_rgba(216,183,126,.45)] transition-shadow' : ''}`}>
      <p className="text-[12.5px] text-[var(--ol-sub)]">{label}</p>
      <p className={`mt-2 text-[26px] lg:text-[30px] font-semibold tabular-nums ${warn ? 'text-[#ff8a7a]' : 'text-[var(--ol-text)]'}`}>{value}</p>
      {sub && <p className="mt-1 text-[12px] text-[var(--ol-mute)]">{sub}</p>}
    </Card>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
}

const TONE: Record<string, string> = {
  gold: 'text-[var(--ol-gold3)] bg-[var(--ol-gold)]/12 shadow-[inset_0_0_0_1px_rgba(216,183,126,.5)]',
  green: 'text-[#7fe0a8] bg-[#4fd18b]/10 shadow-[inset_0_0_0_1px_rgba(79,209,139,.35)]',
  red: 'text-[#ff9b8c] bg-[#ff6b57]/10 shadow-[inset_0_0_0_1px_rgba(255,107,87,.35)]',
  blue: 'text-[#9cc4ff] bg-[#5b9bff]/10 shadow-[inset_0_0_0_1px_rgba(91,155,255,.35)]',
  gray: 'text-[var(--ol-sub)] bg-white/[.04] shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)]',
};
export function Badge({ tone = 'gray', children }: { tone?: keyof typeof TONE | string; children: ReactNode }) {
  return <span className={`inline-flex items-center h-[22px] px-2 rounded-[3px] text-[11.5px] font-medium whitespace-nowrap ${TONE[tone] ?? TONE.gray}`}>{children}</span>;
}

export function Btn({ children, onClick, tone = 'line', small, disabled, type = 'button' }: {
  children: ReactNode; onClick?: () => void; tone?: 'gold' | 'line' | 'red' | 'ghost'; small?: boolean; disabled?: boolean; type?: 'button' | 'submit';
}) {
  const t = {
    gold: 'bg-[var(--ol-gold)] text-[#15110a] font-semibold hover:brightness-110',
    line: 'text-[var(--ol-text)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)] hover:bg-white/[.05]',
    red: 'text-[#ff9b8c] shadow-[inset_0_0_0_1px_rgba(255,107,87,.45)] hover:bg-[#ff6b57]/10',
    ghost: 'text-[var(--ol-sub)] hover:text-[var(--ol-text)]',
  }[tone];
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-[4px] whitespace-nowrap disabled:opacity-40 transition ${small ? 'h-[30px] px-2.5 text-[12.5px]' : 'h-[38px] px-4 text-[13.5px]'} ${t}`}>
      {children}
    </button>
  );
}

export function Filters({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 mb-4">{children}</div>;
}

export function Seg<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="inline-flex flex-wrap gap-1">
      {items.map(([k, l]) => (
        <button key={k || 'all'} onClick={() => onChange(k)} aria-pressed={value === k} className="ol-chip h-[32px] px-3 text-[13px]">{l}</button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = '검색' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => v !== value && onChange(v), 350); return () => clearTimeout(t); }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <label className="relative flex items-center h-[34px] w-full sm:w-[240px] rounded-[4px] shadow-[inset_0_0_0_1px_rgba(255,255,255,.14)] focus-within:shadow-[inset_0_0_0_1px_rgba(216,183,126,.7)]">
      <Ic.Search size={16} className="absolute left-2.5 text-[var(--ol-mute)]" />
      <input value={v} onChange={e => setV(e.target.value)} placeholder={placeholder}
        className="w-full h-full bg-transparent pl-8 pr-3 text-[14px] outline-none placeholder:text-[var(--ol-mute)]" />
    </label>
  );
}

// 표: 넓은 화면=표, 좁은 화면=가로 스크롤
export function Table({ head, children, empty, loading }: { head: string[]; children: ReactNode; empty?: boolean; loading?: boolean }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-[13.5px]">
        <thead>
          <tr className="text-left text-[12px] text-[var(--ol-mute)] border-b border-white/[.07]">
            {head.map((h, i) => <th key={i} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-white/[.05] [&>tr:last-child]:border-0 [&>tr:hover]:bg-white/[.02] [&_td]:px-4 [&_td]:py-3 [&_td]:align-top">
          {children}
        </tbody>
      </table>
      {loading && <p className="py-14 text-center text-[13px] text-[var(--ol-mute)]">불러오는 중…</p>}
      {!loading && empty && <p className="py-14 text-center text-[13px] text-[var(--ol-mute)]">없어요</p>}
    </Card>
  );
}

export function Modal({ open, title, onClose, children, foot }: { open: boolean; title: string; onClose: () => void; children: ReactNode; foot?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="ol-app fixed inset-0 z-[120] !bg-transparent flex items-end sm:items-center justify-center p-2 sm:p-6" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 ol-back-in" />
      <div className="ol-pop relative w-full max-w-[520px] max-h-[88vh]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 h-[56px] border-b border-white/[.07] flex-shrink-0">
          <h3 className="ol-serif-kr text-[17px] font-semibold">{title}</h3>
          <button onClick={onClose} aria-label="닫기" className="-mr-2 w-9 h-9 flex items-center justify-center text-[var(--ol-sub)]"><Ic.Close size={20} /></button>
        </div>
        <div className="px-5 py-5 overflow-y-auto">{children}</div>
        {foot && <div className="px-5 py-4 border-t border-white/[.07] flex justify-end gap-2 flex-shrink-0">{foot}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4 py-2.5 text-[14px]">
      <span className="w-[88px] flex-shrink-0 text-[var(--ol-sub)] text-[13px] pt-[2px]">{label}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

export const inputCls = 'w-full h-[38px] px-3 rounded-[4px] bg-white/[.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,.16)] focus:shadow-[inset_0_0_0_1px_rgba(216,183,126,.8)] outline-none text-[14px] [color-scheme:dark]';

export const won = (n: number) => `${n.toLocaleString('ko-KR')}`;
export const dt = (iso: string | null | undefined, time = false) =>
  iso ? new Date(iso).toLocaleString('ko-KR', time ? { year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' } : { year: '2-digit', month: '2-digit', day: '2-digit' }) : '-';
export const dayInput = (iso: string | null | undefined) => (iso ? new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10) : '');
export const fromDayInput = (d: string) => (d ? new Date(`${d}T23:59:59+09:00`).toISOString() : null);
export const userName = (u: { nickname?: string | null; email: string } | null | undefined) =>
  !u ? '비회원' : u.nickname || (u.email.endsWith('@kakao.manwol') ? '카카오 회원' : u.email.split('@')[0]);
export const tel = (p?: string | null) => (p ? p.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3') : '-');
