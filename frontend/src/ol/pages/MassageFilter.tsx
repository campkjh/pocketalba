// 마사지 고르면 나오는 필터(261212 사장 녹화 참고 — 마맵식): 관리사 칩 줄 · 정렬/코스/빠른 토글 줄 · 전체 화면 '검색 필터'
// 업장 카드 데이터(therapist·categories·facilities·is24h·isOpen·salePrice·appDiscountPct·isPremium)로 화면에서 거름.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ShopCardData } from '../../shop/lib';
import * as Ic from '../icons';
import { Sheet, toAppRoot } from '../ui';

export interface MF { th: string[]; kinds: string[]; fac: string[]; open: boolean; vip: boolean; coupon: boolean; max: number | null }
export const MF0: MF = { th: [], kinds: [], fac: [], open: false, vip: false, coupon: false, max: null };

const TH = ['한국', '중국', '태국', '베트남'];
const KINDS = ['스웨디시', '타이마사지', '아로마', '건식/스포츠', '커플관리', '풋케어', '1인샵'];
const FAC = ['24시간', '주차가능', '샤워가능', '커플실', '수면가능', 'VIP룸', '발렛 가능', '단체예약'];
const P_MIN = 50000, P_MAX = 200000;
export type Sort = 'recommend' | 'rating' | 'distance';
const SORTS: [Sort, string][] = [['recommend', '추천순'], ['rating', '평점순'], ['distance', '가까운순']];

const price = (s: ShopCardData) => s.salePrice ?? s.price ?? null;
export const mfCount = (f: MF) => f.th.length + f.kinds.length + f.fac.length + Number(f.open) + Number(f.vip) + Number(f.coupon) + Number(f.max != null);

export function applyMF(list: ShopCardData[], f: MF) {
  return list.filter(s => {
    if (f.th.length && !f.th.some(t => (t === '그외' ? !TH.includes(s.therapist) : s.therapist === t))) return false;
    if (f.kinds.length && !f.kinds.some(k => s.categories.includes(k))) return false;
    if (f.fac.length && !f.fac.every(x => (x === '24시간' ? s.is24h : (s.facilities ?? []).includes(x)))) return false;
    if (f.open && !s.isOpen) return false;
    if (f.vip && !s.isPremium) return false;
    if (f.coupon && !(s.appDiscountPct > 0)) return false;
    if (f.max != null) { const p = price(s); if (p == null || p > f.max) return false; }
    return true;
  });
}

const won = (n: number) => `₩${n.toLocaleString()}`;
const toggle = (a: string[], v: string) => (a.includes(v) ? a.filter(x => x !== v) : [...a, v]);

function Pill({ on, onClick, children, gold }: { on?: boolean; onClick: () => void; children: ReactNode; gold?: boolean }) {
  return (
    <button onClick={onClick} aria-pressed={!!on}
      className={`flex-shrink-0 h-[32px] px-3 text-[12.5px] flex items-center gap-1 border transition-colors ${on ? (gold ? 'bg-[var(--ol-gold)] text-[#15110a] border-[var(--ol-gold)] font-semibold' : 'bg-white/[.1] text-white border-white/40') : 'text-[var(--ol-sub)] border-white/[.12]'}`}>
      {children}
    </button>
  );
}

// ── 목록 위 두 줄 ──
export function MassageBar({ f, setF, sort, setSort, all }: { f: MF; setF: (f: MF) => void; sort: Sort; setSort: (s: Sort) => void; all: ShopCardData[] }) {
  const [full, setFull] = useState(false);
  const [course, setCourse] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const n = mfCount(f);
  return (
    <div className="mt-2.5 ol-fade-in">
      <div className="px-4 flex items-center gap-1.5 ol-scroll-x">
        <button onClick={() => setFull(true)} aria-label="검색 필터" className="relative flex-shrink-0 w-[34px] h-[32px] border border-white/[.16] flex items-center justify-center text-[var(--ol-gold)]">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
          {n > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--ol-gold)] text-[#15110a] text-[10px] font-bold flex items-center justify-center">{n}</span>}
        </button>
        <span className="w-px h-4 bg-white/15 mx-0.5 flex-shrink-0" />
        <Pill on={f.th.length === 0} onClick={() => setF({ ...f, th: [] })}>전체</Pill>
        {[...TH, '그외'].map(t => <Pill key={t} on={f.th.includes(t)} onClick={() => setF({ ...f, th: toggle(f.th, t) })}>{t}</Pill>)}
      </div>
      <div className="mt-2 px-4 flex items-center gap-1.5 ol-scroll-x">
        <Pill gold on onClick={() => setSortOpen(true)}>{SORTS.find(s => s[0] === sort)?.[1]}<Ic.Down size={13} /></Pill>
        <Pill on={f.kinds.length > 0} onClick={() => setCourse(true)}>코스{f.kinds.length > 0 && ` ${f.kinds.length}`}</Pill>
        <Pill on={f.open} onClick={() => setF({ ...f, open: !f.open })}>영업중</Pill>
        <Pill on={f.fac.includes('24시간')} onClick={() => setF({ ...f, fac: toggle(f.fac, '24시간') })}>24시간</Pill>
        <Pill on={f.coupon} onClick={() => setF({ ...f, coupon: !f.coupon })}>쿠폰혜택</Pill>
        <Pill on={f.vip} onClick={() => setF({ ...f, vip: !f.vip })}>VIP 인증</Pill>
        <Pill on={f.fac.includes('커플실')} onClick={() => setF({ ...f, fac: toggle(f.fac, '커플실') })}>커플실</Pill>
      </div>

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)} title="정렬">
        <ul className="ol-list">
          {SORTS.map(([k, l]) => (
            <li key={k}><button onClick={() => { setSort(k); setSortOpen(false); }} className={`w-full py-3.5 flex items-center justify-between text-[15px] ${sort === k ? 'text-[var(--ol-gold)]' : ''}`}>{l}{sort === k && <Ic.Check size={18} />}</button></li>
          ))}
        </ul>
      </Sheet>
      <CourseSheet open={course} value={f.kinds} onClose={() => setCourse(false)} onApply={kinds => { setF({ ...f, kinds }); setCourse(false); }} />
      {full && toAppRoot(<FilterScreen init={f} all={all} onClose={() => setFull(false)} onApply={v => { setF(v); setFull(false); }} />)}
    </div>
  );
}

function CourseSheet({ open, value, onClose, onApply }: { open: boolean; value: string[]; onClose: () => void; onApply: (v: string[]) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => { if (open) setV(value); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet open={open} onClose={onClose} title="코스 선택">
      <button onClick={() => setV([])} className="absolute right-5 top-6 text-[12.5px] text-[var(--ol-mute)]">초기화</button>
      <div className="flex flex-wrap gap-1.5">{KINDS.map(k => <Pill key={k} on={v.includes(k)} onClick={() => setV(toggle(v, k))}>{k}</Pill>)}</div>
      <div className="mt-6 grid grid-cols-[1fr_2fr] gap-2">
        <button onClick={onClose} className="h-[46px] ol-btn-line text-[14px]">닫기</button>
        <button onClick={() => onApply(v)} className="h-[46px] ol-btn-gold text-[14.5px]">적용하기</button>
      </div>
    </Sheet>
  );
}

// 필터 화면 조각(컴포넌트 밖에 둬야 가격 막대 끌 때 다시 그려지지 않음)
function Sec({ t, children }: { t: string; children: ReactNode }) {
  return <section className="py-6 border-b border-white/[.07]"><p className="ol-eyebrow !text-[10px] mb-0.5">{t}</p>{children}</section>;
}
function Sw({ on, t, d, onClick }: { on: boolean; t: string; d: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full py-3 flex items-center justify-between text-left">
      <span><span className="block text-[14.5px]">{t}</span><span className="block mt-0.5 text-[11.5px] text-[var(--ol-mute)]">{d}</span></span>
      <span className={`w-[42px] h-[24px] rounded-full p-[3px] transition-colors ${on ? 'bg-[var(--ol-gold)]' : 'bg-white/15'}`}><span className={`block w-[18px] h-[18px] rounded-full bg-white transition-transform ${on ? 'translate-x-[18px]' : ''}`} /></span>
    </button>
  );
}

// ── 전체 화면 '검색 필터' ──
function FilterScreen({ init, all, onClose, onApply }: { init: MF; all: ShopCardData[]; onClose: () => void; onApply: (f: MF) => void }) {
  const [f, setF] = useState<MF>(init);
  useEffect(() => { const p = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = p; }; }, []);
  const avg = useMemo(() => {
    const ps = all.map(price).filter((x): x is number => x != null);
    return ps.length ? Math.round(ps.reduce((a, b) => a + b, 0) / ps.length / 10000) * 10000 : 100000;
  }, [all]);
  const hit = applyMF(all, f).length;
  const max = f.max ?? P_MAX;
  return (
    <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-[96] bg-[#0b0b0d] flex flex-col ol-page-in">
      <header className="h-[56px] px-4 flex items-center justify-between border-b border-white/[.08]">
        <button onClick={onClose} aria-label="닫기" className="-ml-1 w-9 h-9 flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
        </button>
        <h2 className="ol-serif-kr text-[16px]">검색 필터</h2>
        <span className="w-9" />
      </header>
      <div className="flex-1 overflow-y-auto px-5">
        <Sec t="CONDITION · 예약 조건">
          <Sw on={f.open} t="지금 영업중인 샵" d="지금 바로 방문할 수 있는 곳" onClick={() => setF({ ...f, open: !f.open })} />
          <Sw on={f.vip} t="VIP 인증 업장" d="만월연회가 직접 확인한 프리미엄 업장" onClick={() => setF({ ...f, vip: !f.vip })} />
          <Sw on={f.coupon} t="쿠폰 혜택" d="멤버 할인 쿠폰을 쓸 수 있는 곳" onClick={() => setF({ ...f, coupon: !f.coupon })} />
        </Sec>
        <Sec t="COURSE · 관리 종목">
          <div className="mt-3 flex flex-wrap gap-1.5">{KINDS.map(k => <Pill key={k} on={f.kinds.includes(k)} onClick={() => setF({ ...f, kinds: toggle(f.kinds, k) })}>{k}</Pill>)}</div>
        </Sec>
        <Sec t="THERAPIST · 관리사">
          <div className="mt-3 flex flex-wrap gap-1.5">{[...TH, '그외'].map(t => <Pill key={t} on={f.th.includes(t)} onClick={() => setF({ ...f, th: toggle(f.th, t) })}>{t === '그외' ? '기타' : `${t}관리사`}</Pill>)}</div>
        </Sec>
        <Sec t="FACILITY · 매장 시설">
          <div className="mt-3 flex flex-wrap gap-1.5">{FAC.map(x => <Pill key={x} on={f.fac.includes(x)} onClick={() => setF({ ...f, fac: toggle(f.fac, x) })}>{x}</Pill>)}</div>
        </Sec>
        <Sec t="PRICE · 가격">
          <p className="mt-3 text-[13px] text-[var(--ol-sub)]">만월연회에 등록된 평균 마사지 가격은 <b className="text-[var(--ol-text)] font-semibold">{won(avg)}</b>입니다.</p>
          <input type="range" min={P_MIN} max={P_MAX} step={10000} value={max} onChange={e => { const v = Number(e.target.value); setF({ ...f, max: v >= P_MAX ? null : v }); }}
            className="ol-range mt-6 w-full" style={{ ['--p' as string]: `${((max - P_MIN) / (P_MAX - P_MIN)) * 100}%` }} aria-label="최대 가격" />
          <p className="mt-3 text-center text-[14px]">설정 가격: <b className="text-[var(--ol-gold)] font-semibold">{f.max == null ? '제한 없음' : `${won(f.max)} 이하`}</b></p>
        </Sec>
        <div className="h-6" />
      </div>
      <footer className="px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] border-t border-white/[.08] grid grid-cols-[auto_1fr] gap-3 items-center">
        <button onClick={() => setF(MF0)} className="px-2 h-[46px] text-[13px] text-[var(--ol-sub)] flex items-center gap-1.5">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" /></svg>필터 초기화
        </button>
        <button onClick={() => onApply(f)} className="h-[48px] ol-btn-gold text-[15px]">{hit}곳 보기 · 필터 적용</button>
      </footer>
    </div>
  );
}
