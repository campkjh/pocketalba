// 샵 화면 공통 조각: 카드·줄·평점·뒤로가기 머리·빈 화면
import { Link, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { IconChevronLeft, IconChevronRight, IconStar, TherapistDot } from './icons';
import { distLabel, hoursLabel, ShopCardData, TAG_STYLE, won } from './lib';

export function ShopImage({ src, alt, className = '' }: { src: string | null | undefined; alt: string; className?: string }) {
  return (
    <img
      src={src || '/shops/room-1.svg'}
      alt={alt}
      loading="lazy"
      className={`object-cover bg-[#E9EBEF] ${className}`}
      onError={e => { (e.currentTarget as HTMLImageElement).src = '/shops/room-1.svg'; }}
    />
  );
}

export function Rating({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  if (!value) return <span className="inline-flex items-center px-1.5 h-[18px] rounded bg-[#EEF4FF] text-[var(--pa-blue)] text-[11.5px] font-semibold">신규</span>;
  return (
    <span className="inline-flex items-center gap-0.5 text-[13px]">
      <IconStar size={size} className="text-[#FFB020]" />
      <b className="text-[#111] font-semibold">{value ? (Number.isInteger(value) ? value : value.toFixed(1)) : 0}</b>
      {count != null && <span className="text-[#8B8F98]">({count})</span>}
    </span>
  );
}

function TagRibbon({ tags, className = '' }: { tags: string[]; className?: string }) {
  const t = tags.map(x => TAG_STYLE[x]).filter(Boolean)[0];
  if (!t) return null;
  return <span className={`absolute left-2 bottom-2 px-1.5 py-[3px] rounded text-[11px] font-semibold text-white ${t.cls} ${className}`}>{t.label}</span>;
}

/** 가로 스크롤용 큰 카드 (추천샵·예약확정 우수·인기) */
export function ShopCardH({ s, badge, width = 'w-[230px]' }: { s: ShopCardData; badge?: ReactNode; width?: string }) {
  return (
    <Link to={`/shops/${s.id}`} className={`${width} flex-shrink-0 rounded-2xl bg-white border border-[#EEF0F3] overflow-hidden active:scale-[.99] transition`}>
      <div className="relative aspect-[16/10]">
        <ShopImage src={s.image} alt={`${s.name} 매장`} className="w-full h-full" />
        {badge && <span className="absolute left-2 top-2 px-1.5 py-[3px] rounded bg-black/65 text-white text-[11px] font-medium">{badge}</span>}
        <TagRibbon tags={s.eventTags} />
      </div>
      <div className="px-3 pt-2.5 pb-3">
        <p className="text-[15px] leading-tight truncate"><span className="text-[#6B7280]">{s.area}</span> <b className="font-bold text-[#111]">{s.name}</b></p>
        <p className="mt-1 flex items-center gap-1 text-[12.5px] text-[#8B8F98] truncate">
          <Rating value={s.rating} count={s.reviewCount} /> <span>· {s.mainType}</span>{s.distance != null && <span>· {distLabel(s.distance)}</span>}
        </p>
        <PriceLine s={s} />
      </div>
    </Link>
  );
}

export function PriceLine({ s, from }: { s: ShopCardData; from?: boolean }) {
  if (s.salePrice == null) return <p className="mt-1.5 text-[13px] text-[#8B8F98]">가격 문의</p>;
  return (
    <div className="mt-1.5">
      <p className="text-[15px]">
        {s.discountPct > 0 && <span className="text-[var(--pa-red)] font-semibold mr-1">{s.discountPct}%</span>}
        <b className="font-bold text-[#111]">{won(s.salePrice)}{from ? '~' : ''}</b>
      </p>
      {s.appPrice != null && (
        <p className="mt-1 flex items-center gap-1.5">
          <span className="px-1.5 py-[1px] rounded border border-[var(--pa-red)]/40 bg-[#FFF3F3] text-[var(--pa-red)] text-[11px] font-semibold">앱예약 {s.appDiscountPct}%</span>
          <b className="text-[14px] text-[var(--pa-red)]">{won(s.appPrice)}</b>
        </p>
      )}
    </div>
  );
}

/** 세로 목록 줄 (지금 나와 가까운 샵) */
export function ShopRow({ s }: { s: ShopCardData }) {
  return (
    <Link to={`/shops/${s.id}`} className="flex gap-3 py-3.5 active:bg-[#F7F8FA]">
      <div className="relative w-[104px] h-[104px] rounded-xl overflow-hidden flex-shrink-0">
        <ShopImage src={s.image} alt={`${s.name} 매장`} className="w-full h-full" />
        <TagRibbon tags={s.eventTags} className="left-1.5 bottom-1.5" />
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="text-[16px] font-bold text-[#111] truncate">{s.name}</p>
        <p className="mt-1"><Rating value={s.rating} count={s.reviewCount} /></p>
        <p className="mt-1 text-[13px] text-[#6B7280] truncate">{s.categories.slice(0, 5).join(', ')}</p>
        <p className="mt-0.5 text-[13px] text-[#8B8F98] truncate">{s.station || s.area}{s.distance != null && ` · ${distLabel(s.distance)}`}</p>
        {s.salePrice != null && (
          <p className="mt-1 text-[14px]">
            {s.discountPct > 0 && <span className="text-[var(--pa-red)] font-semibold mr-1">{s.discountPct}%</span>}
            <b className="text-[#111]">{won(s.salePrice)}~</b>
          </p>
        )}
      </div>
    </Link>
  );
}

/** 지도 아래 시트·검색 결과용 줄 (영업시간·실시간예약 표시) */
export function ShopListItem({ s }: { s: ShopCardData }) {
  return (
    <Link to={`/shops/${s.id}`} className="flex gap-3 py-3.5 border-b border-[#F0F1F4] last:border-0">
      <div className="relative w-[92px] h-[92px] rounded-xl overflow-hidden flex-shrink-0">
        <ShopImage src={s.image} alt={`${s.name} 매장`} className="w-full h-full" />
        <span className="absolute left-1 top-1"><TherapistDot kind={s.therapist} size={18} /></span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15.5px] truncate"><span className="text-[#6B7280]">{s.area}</span> <b className="text-[#111]">{s.name}</b></p>
        <p className="mt-0.5 text-[12.5px] text-[#8B8F98] flex items-center gap-1">
          <Rating value={s.rating} size={13} /> <span>{s.reviewCount ? `(후기 ${s.reviewCount}건) · ` : ''}{hoursLabel(s)}</span>
          {!s.isOpen && <span className="text-[#B0B4BC]">· 영업전</span>}
        </p>
        <p className="mt-0.5 text-[12.5px] text-[#8B8F98] truncate">내 위치 {distLabel(s.distance)}{s.station ? ` · ${s.station}` : ''}</p>
        <div className="mt-1 flex items-center justify-between">
          <p className="text-[14px]">
            {s.discountPct > 0 && <span className="text-[var(--pa-red)] font-semibold mr-1">{s.discountPct}%</span>}
            <b className="text-[#111]">{won(s.salePrice)}~</b>
          </p>
          {s.appDiscountPct > 0 && <span className="text-[11.5px] font-semibold text-[var(--pa-red)]">⚡ 실시간예약</span>}
        </div>
      </div>
    </Link>
  );
}

export function SectionTitle({ children, more }: { children: ReactNode; more?: string }) {
  return (
    <div className="flex items-end justify-between px-4 mb-3">
      <h2 className="text-[19px] font-bold text-[#111] tracking-[-0.02em]">{children}</h2>
      {more && (
        <Link to={more} className="flex items-center text-[13px] text-[#8B8F98]">더보기<IconChevronRight size={14} /></Link>
      )}
    </div>
  );
}

export function HScroll({ children }: { children: ReactNode }) {
  return <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1 snap-x">{children}</div>;
}

/** 서브 화면 머리: ‹ 제목 (오른쪽 칸) */
export function PageHeader({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  const nav = useNavigate();
  return (
    <header className="sticky top-0 z-40 h-[54px] bg-white flex items-center justify-between px-2 border-b border-[#F0F1F4]">
      <button onClick={onBack ?? (() => (window.history.length > 1 ? nav(-1) : nav('/')))} className="w-10 h-10 flex items-center justify-center" aria-label="뒤로">
        <IconChevronLeft size={24} />
      </button>
      <h1 className="absolute left-1/2 -translate-x-1/2 text-[17px] font-bold text-[#111]">{title}</h1>
      <div className="min-w-10 flex justify-end pr-1">{right}</div>
    </header>
  );
}

export function Empty({ icon, title, desc, action }: { icon?: ReactNode; title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-6">
      {icon && <div className="w-16 h-16 rounded-full bg-[#F2F3F6] flex items-center justify-center text-[#9AA0A8] mb-4">{icon}</div>}
      <p className="text-[16px] font-semibold text-[#333]">{title}</p>
      {desc && <p className="mt-1.5 text-[14px] text-[#8B8F98] leading-relaxed whitespace-pre-line">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Chip({ active, onClick, children, className = '' }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button onClick={onClick}
      className={`flex-shrink-0 h-9 px-3.5 rounded-full text-[14px] border transition ${active ? 'bg-[#2B2F36] border-[#2B2F36] text-white font-semibold' : 'bg-white border-[#E3E5E9] text-[#333]'} ${className}`}>
      {children}
    </button>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-[#EEF0F3] rounded-xl ${className}`} />;
}

export function BottomBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-white border-t border-[#EEF0F3] px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] flex gap-2">
      {children}
    </div>
  );
}
