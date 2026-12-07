import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { HomeHeader } from '../AppShell';
import { IconChevronRight, IconLocate, IconSearch, TherapistDot } from '../icons';
import { EVENT_FILTERS, hereQuery, ShopCardData, TAG_STYLE, useGender, useHere, won, distLabel } from '../lib';
import { Chip, HScroll, Rating, SectionTitle, ShopCardH, ShopImage, ShopRow, Skeleton } from '../ui';

interface HomeData {
  areaLabel: string | null;
  nearCount: number;
  premium: ShopCardData[];
  recommend: ShopCardData[];
  near: ShopCardData[];
  confirmed: ShopCardData[];
  hot: ShopCardData[];
  events: ShopCardData[];
}

function PinsArt() {
  // 위치 상자 오른쪽 그림: 지도 조각 위 핀 두 개
  return (
    <svg width="92" height="78" viewBox="0 0 92 78" aria-hidden className="flex-shrink-0">
      <path d="M8 52 40 38l44 14-32 16z" fill="#F1F3F6" />
      <path d="M8 52 40 38l44 14-32 16z" fill="none" stroke="#E2E5EA" />
      <path d="M24 46 60 60M44 40l-10 22" stroke="#fff" strokeWidth="3" />
      <path d="M56 50s-12-10-12-19a12 12 0 0 1 24 0c0 9-12 19-12 19z" fill="var(--pa-red)" />
      <circle cx="56" cy="31" r="5" fill="#fff" />
      <path d="M77 58s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" fill="#FF8A80" />
      <circle cx="77" cy="47" r="2.6" fill="#fff" />
    </svg>
  );
}

export default function Home() {
  const { here, denied, locate } = useHere();
  const [gender] = useGender();
  const [data, setData] = useState<HomeData | null>(null);
  const [ev, setEv] = useState('');

  useEffect(() => {
    let alive = true;
    api.get(`/shops/home?${hereQuery(here, gender)}`).then(r => { if (alive) setData(r.data); }).catch(() => {});
    return () => { alive = false; };
  }, [here.lat, here.lng, gender]); // eslint-disable-line react-hooks/exhaustive-deps

  const events = useMemo(() => (data?.events ?? []).filter(s => !ev || s.eventTags.includes(ev)).slice(0, 12), [data, ev]);
  const premium = data ? (data.premium.length ? data.premium : data.recommend.slice(0, 10)) : [];

  return (
    <div className="bg-white">
      <HomeHeader />

      {/* 위치 상자 */}
      <section className="px-4 pt-2">
        <div className="rounded-2xl bg-white border border-[#EEF0F3] shadow-[0_2px_10px_rgba(0,0,0,.04)] p-4 flex items-center justify-between">
          {data ? (
            here.real ? (
              <div className="min-w-0">
                <p className="text-[16.5px] leading-snug text-[#222]">{data.areaLabel ?? '이 근처'}에 계시나요?</p>
                <p className="text-[16.5px] leading-snug text-[#222]">내 주변에 <b className="text-[var(--pa-red)] underline underline-offset-4 decoration-2">{data.nearCount}개</b> 샵이 있어요</p>
                <Link to="/nearby" className="mt-3 inline-flex items-center h-10 px-4 rounded-xl bg-[var(--pa-red)] text-white text-[14.5px] font-semibold">
                  내 주변샵 지도보기
                </Link>
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-[16.5px] leading-snug text-[#222]">위치를 켜면 <b className="text-[var(--pa-red)]">가까운 샵</b>부터</p>
                <p className="text-[16.5px] leading-snug text-[#222]">거리순으로 보여 드려요</p>
                <button onClick={locate} className="mt-3 inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[var(--pa-red)] text-white text-[14.5px] font-semibold">
                  <IconLocate size={18} />내 위치 켜기
                </button>
                {denied && <p className="mt-2 text-[12px] text-[#8B8F98]">브라우저 설정에서 위치 권한을 허용해 주세요. 지금은 강남역 기준이에요.</p>}
              </div>
            )
          ) : (
            <div className="flex-1"><Skeleton className="h-5 w-48 mb-2" /><Skeleton className="h-5 w-40 mb-3" /><Skeleton className="h-10 w-36" /></div>
          )}
          <PinsArt />
        </div>
      </section>

      {/* 검색창 */}
      <section className="px-4 mt-3">
        <Link to="/search" className="h-12 rounded-xl bg-white border border-[#E3E5E9] flex items-center gap-2 px-4 text-[#9AA0A8] text-[15px]">
          <IconSearch size={20} className="text-[#333]" />지역, 지하철역, 샵명 검색
        </Link>
      </section>

      <div className="h-2.5 bg-[var(--pa-bg)] mt-5" />

      {/* 추천샵 */}
      <section className="pt-6">
        <SectionTitle>포켓 추천샵 <span className="text-[var(--pa-blue)]">프리미엄</span></SectionTitle>
        <HScroll>
          {data ? premium.map(s => <ShopCardH key={s.id} s={s} />) : [0, 1].map(i => <Skeleton key={i} className="w-[230px] h-[250px] flex-shrink-0" />)}
        </HScroll>
      </section>

      {/* 가까운 샵 */}
      <section className="pt-8">
        <SectionTitle more="/nearby?view=list">지금 나와 <span className="text-[var(--pa-blue)]">가까운 샵</span></SectionTitle>
        <div className="px-4 divide-y divide-[#F0F1F4]">
          {data ? data.near.slice(0, 8).map(s => <ShopRow key={s.id} s={s} />) : [0, 1, 2].map(i => <Skeleton key={i} className="h-[104px] my-3" />)}
        </div>
        <div className="px-4 mt-2">
          <Link to="/nearby?view=list" className="h-11 rounded-xl border border-[#E3E5E9] flex items-center justify-center text-[14px] text-[#333]">
            가까운 샵 더보기 <IconChevronRight size={16} />
          </Link>
        </div>
      </section>

      {/* 예약확정 우수 */}
      {!!data?.confirmed.length && (
        <section className="pt-9">
          <SectionTitle more="/search?sort=confirm">예약확정 <span className="text-[var(--pa-blue)]">우수 매장</span></SectionTitle>
          <HScroll>{data.confirmed.map(s => <ShopCardH key={s.id} s={s} badge={`확정률 ${s.confirmRate}%`} width="w-[200px]" />)}</HScroll>
        </section>
      )}

      {/* 인기 */}
      {!!data?.hot.length && (
        <section className="pt-9">
          <SectionTitle more="/search?sort=reviews">우리동네 <span className="text-[var(--pa-red)]">인기 HOT</span></SectionTitle>
          <HScroll>{data.hot.map(s => <ShopCardH key={s.id} s={s} width="w-[200px]" />)}</HScroll>
        </section>
      )}

      {/* 이벤트 */}
      {!!data?.events.length && (
        <section className="pt-9">
          <SectionTitle more={`/search?event=${encodeURIComponent(ev)}`}>이벤트 진행 중인 샵</SectionTitle>
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-3">
            <Chip active={!ev} onClick={() => setEv('')}>전체</Chip>
            {EVENT_FILTERS.map(e => <Chip key={e} active={ev === e} onClick={() => setEv(e)}>{e}</Chip>)}
          </div>
          <div className="px-4 grid grid-cols-2 gap-3">
            {events.map(s => {
              const tag = s.eventTags.find(t => !ev || t === ev) ?? s.eventTags[0];
              return (
                <Link key={s.id} to={`/shops/${s.id}`} className="rounded-2xl border border-[#EEF0F3] overflow-hidden">
                  <div className="relative aspect-[4/3]">
                    <ShopImage src={s.image} alt={`${s.name} 매장`} className="w-full h-full" />
                    <span className={`absolute left-2 top-2 px-1.5 py-[3px] rounded text-[11px] font-semibold text-white ${TAG_STYLE[tag]?.cls ?? 'bg-black/60'}`}>{tag}</span>
                  </div>
                  <div className="p-2.5">
                    <p className="text-[14px] truncate"><span className="text-[#6B7280]">{s.area}</span> <b>{s.name}</b></p>
                    <p className="mt-0.5 text-[12px] text-[#8B8F98] flex items-center gap-1"><Rating value={s.rating} count={s.reviewCount} size={12} /> · {distLabel(s.distance)}</p>
                    <p className="mt-1 text-[13.5px]">{s.discountPct > 0 && <span className="text-[var(--pa-red)] font-semibold mr-1">{s.discountPct}%</span>}<b>{won(s.salePrice)}</b></p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 관리사 국적 안내 */}
      <section className="mx-4 mt-9 rounded-2xl bg-[var(--pa-bg)] p-4">
        <p className="text-[14px] font-semibold text-[#333] mb-2">지도·목록의 동그라미 표시</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[#555]">
          {['한국', '중국', '태국', '베트남'].map(k => <span key={k} className="flex items-center gap-1.5"><TherapistDot kind={k} size={16} />{k} 관리사</span>)}
        </div>
      </section>

      <footer className="mt-8 px-4 py-7 bg-[var(--pa-bg)] text-[12px] leading-relaxed text-[#8B8F98]">
        <div className="flex gap-3 mb-3 text-[#555] text-[13px]">
          <Link to="/notices">공지사항</Link><span className="text-[#D0D3D9]">|</span>
          <Link to="/business/shops">샵 입점 문의</Link><span className="text-[#D0D3D9]">|</span>
          <Link to="/reservations/lookup">비회원 예약조회</Link>
        </div>
        <p>포켓알바는 통신판매중개자로서 예약·이용·환불에 대한 의무와 책임은 각 샵에 있습니다.</p>
        <p className="mt-1">퇴폐·불법 영업 샵은 신고해 주시면 확인 후 바로 내립니다.</p>
        <p className="mt-3">© 포켓알바</p>
      </footer>
    </div>
  );
}
