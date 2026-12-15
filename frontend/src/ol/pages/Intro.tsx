// 첫 화면(261214 사장 시안): 보름달 + 夜之天下 풀이(261214 만월연회 → 밤의천하) + 네 갈래(유흥정보·마사지·VIP·커뮤니티)
// 로그인 안 했으면 어느 칸을 눌러도 로그인(가는 곳은 from 으로 넘겨 로그인 뒤 그리로) · 로그인했으면 바로 그 화면.
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export const INTRO_SEEN = 'mw_intro_seen';

const gold = { stroke: 'currentColor', fill: 'none', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const IcWine = () => (<svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true"><path {...gold} d="M10 4h12c0 7-1.6 12-6 12s-6-5-6-12zM16 16v11M11 27h10" /><path d="M10.6 10h10.8c-.5 3.6-2 6-5.4 6s-4.9-2.4-5.4-6z" fill="currentColor" opacity=".35" /></svg>);
const IcLotus = () => (<svg width="38" height="34" viewBox="0 0 36 32" aria-hidden="true"><path {...gold} d="M18 25c-3-3-4.5-7-4.5-11S15.5 6 18 4c2.5 2 4.5 6 4.5 10S21 22 18 25zM18 25c-4 0-8.5-2-10.5-7 1.6-.8 3.6-1 5.6-.6M18 25c4 0 8.5-2 10.5-7-1.6-.8-3.6-1-5.6-.6M18 25c-5.5 1-11-.5-14-5 1.4-.4 2.8-.5 4.2-.3M18 25c5.5 1 11-.5 14-5-1.4-.4-2.8-.5-4.2-.3" /></svg>);
const IcCrown = () => (<svg width="40" height="34" viewBox="0 0 36 30" aria-hidden="true"><path {...gold} d="M5 22 3 8l8 6 7-10 7 10 8-6-2 14zM5 26h26" /><circle cx="3" cy="8" r="1.4" fill="currentColor" /><circle cx="18" cy="4" r="1.4" fill="currentColor" /><circle cx="33" cy="8" r="1.4" fill="currentColor" /><path d="M18 14l1.8 3-1.8 3-1.8-3z" fill="currentColor" /></svg>);
const IcTalk = () => (<svg width="36" height="34" viewBox="0 0 32 30" aria-hidden="true"><path {...gold} d="M16 4C9 4 4 8.3 4 13.6c0 3.2 1.8 6 4.7 7.8L7.6 26l5.2-2.8c1 .2 2.1.3 3.2.3 7 0 12-4.3 12-9.9S23 4 16 4z" /><circle cx="11" cy="14" r="1.3" fill="currentColor" /><circle cx="16" cy="14" r="1.3" fill="currentColor" /><circle cx="21" cy="14" r="1.3" fill="currentColor" /></svg>);

const DOORS: { to: string; ko: string; en: string; ic: ReactNode }[] = [
  { to: '/partners', ko: '유흥정보', en: 'NIGHTLIFE', ic: <IcWine /> },
  { to: '/partners?cat=massage', ko: '마사지', en: 'WELLNESS', ic: <IcLotus /> },
  { to: '/', ko: 'VIP ZONE', en: 'PREMIUM EXPERIENCE', ic: <IcCrown /> },
  { to: '/community', ko: '커뮤니티', en: 'COMMUNITY', ic: <IcTalk /> },
];
const HANJA: [string, string][] = [['夜', '밤, 어둠이 내린 시간.'], ['之', '~의, 서로를 잇다.'], ['天', '하늘, 가장 높은 곳.'], ['下', '아래, 온 세상을 품다.']];

// 보름달(그림 파일 없이 SVG — 잡티 무늬 + 은은한 테두리 빛)
function Moon() {
  return (
    <div className="relative mx-auto w-[clamp(88px,14svh,148px)] h-[clamp(88px,14svh,148px)]">
      <span className="absolute -inset-[22px] rounded-full border border-[rgba(216,183,126,.16)]" />
      <span className="absolute -inset-[44px] rounded-full border border-[rgba(216,183,126,.07)]" />
      <svg viewBox="0 0 200 200" className="relative w-full h-full ol-moon-glow" aria-hidden="true">
        <defs>
          <radialGradient id="mwMoon" cx="42%" cy="38%" r="65%"><stop offset="0" stopColor="#f6e9c6" /><stop offset=".6" stopColor="#dcc28c" /><stop offset="1" stopColor="#a8884e" /></radialGradient>
          <filter id="mwCrater"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="4" seed="7" /><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .27  0 0 0 0 .14  0 0 0 -1.6 1.05" /></filter>
          <clipPath id="mwClip"><circle cx="100" cy="100" r="99" /></clipPath>
        </defs>
        <circle cx="100" cy="100" r="99" fill="url(#mwMoon)" />
        <rect width="200" height="200" filter="url(#mwCrater)" clipPath="url(#mwClip)" opacity=".55" />
      </svg>
    </div>
  );
}

export default function Intro() {
  const { user } = useAuth();
  const nav = useNavigate();
  const go = (to: string) => {
    try { localStorage.setItem(INTRO_SEEN, '1'); } catch { /* 사생활 모드 */ }
    if (user) nav(to);
    else nav('/login', { state: { from: to } });
  };
  return (
    <div className="relative min-h-[100svh] overflow-hidden bg-[#070708] text-[var(--ol-text)] flex flex-col">
      {/* 금빛 물결 선 */}
      <svg className="absolute inset-x-0 top-[110px] w-full h-[260px] pointer-events-none" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
        {[0, 6, 12, 18].map(d => (
          <path key={d} d={`M0 ${120 + d} C 90 ${60 + d}, 140 ${210 + d}, 210 ${200 + d} S 340 ${90 + d}, 400 ${30 + d}`} fill="none" stroke="#d8b77e" strokeOpacity={0.22 - d / 120} strokeWidth=".6" />
        ))}
      </svg>
      <header className="relative h-[60px] px-6 pt-[env(safe-area-inset-top)] flex items-center justify-between">
        <span className="ol-serif-kr font-semibold text-[16px] tracking-[.2em] ol-gold-text">밤의천하</span>
        <Link to={user ? '/' : '/login'} className="text-[12.5px] tracking-[.12em] text-[var(--ol-sub)]">{user ? '홈으로' : '로그인'}</Link>
      </header>

      <main className="relative flex-1 flex flex-col items-center px-6 pt-[clamp(6px,2svh,32px)]">
        <div className="ol-page-in"><Moon /></div>
        <h1 className="mt-[clamp(16px,3svh,36px)] ol-serif-kr text-[clamp(32px,4.8svh,40px)] leading-none tracking-[.3em] pl-[.3em] ol-gold-text ol-fade-in">夜之天下</h1>
        <div className="mt-[clamp(10px,1.8svh,16px)] w-full max-w-[300px] flex items-center gap-4">
          <span className="flex-1 h-px bg-gradient-to-r from-transparent to-[rgba(216,183,126,.5)]" />
          <span className="ol-serif-kr text-[15px] tracking-[.5em] pl-[.5em] text-[var(--ol-gold)]">밤의천하</span>
          <span className="flex-1 h-px bg-gradient-to-l from-transparent to-[rgba(216,183,126,.5)]" />
        </div>
        <dl className="mt-[clamp(12px,2.4svh,24px)] space-y-[clamp(2px,.6svh,6px)] text-[12.5px] text-white/75">
          {HANJA.map(([h, m]) => (
            <div key={h} className="flex gap-2.5"><dt className="ol-serif-kr text-[var(--ol-gold)]">{h}</dt><dd>·&nbsp; {m}</dd></div>
          ))}
        </dl>
        <p className="mt-[clamp(14px,3svh,32px)] ol-serif-kr text-[clamp(19px,2.8svh,22px)] tracking-[.06em] text-[#ead7ad]">당신의 특별한 하루를.</p>

        <div className="mt-[clamp(14px,3svh,32px)] w-full grid grid-cols-2 gap-3 ol-list">
          {DOORS.map(d => (
            <button key={d.ko} onClick={() => go(d.to)} className="mw-door group h-[clamp(92px,13.5svh,124px)] flex flex-col items-center justify-center text-[var(--ol-gold)]">
              <span className="transition-transform duration-500 group-active:scale-90">{d.ic}</span>
              <b className="mt-2.5 ol-serif-kr text-[19px] font-semibold text-[#f1e3c2]">{d.ko}</b>
              <span className="mt-1 whitespace-nowrap text-[9px] tracking-[.26em] pl-[.26em] text-[var(--ol-gold)]/80">{d.en}</span>
            </button>
          ))}
        </div>
      </main>

      <footer className="relative mt-[clamp(10px,1.8svh,32px)] mx-6 pt-[clamp(10px,1.8svh,20px)] pb-[calc(clamp(10px,1.8svh,20px)+env(safe-area-inset-bottom))] border-t border-white/[.08] text-center">
        <p className="text-[10px] tracking-[.32em] text-[var(--ol-sub)]">PRIVATE LIFESTYLE PLATFORM</p>
        <p className="mt-1.5 text-[11px] text-white/40">© 밤의천하. All rights reserved.</p>
      </footer>
    </div>
  );
}
