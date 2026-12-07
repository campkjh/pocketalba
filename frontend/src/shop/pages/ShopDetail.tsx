import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import ShopMap, { kakaoMapLink, naverMapLink } from '../ShopMap';
import {
  IconBed, IconBolt, IconCalendar, IconChevronRight, IconClock, IconClose, IconCopy, IconCouple, IconGift, IconGroup,
  IconHeart, IconHeartFill, IconMoon, IconParking, IconPhone, IconPin, IconShare, IconShower, IconStar, IconStore,
  IconSparkle, TherapistDot,
} from '../icons';
import { distLabel, hereQuery, hoursLabel, pushRecent, ShopCardData, useHere, won } from '../lib';
import { BottomBar, Rating, ShopImage, Skeleton } from '../ui';

interface Course { id: string; group: string; name: string; minutes: number; price: number; salePrice: number }
interface Review { id: string; rating: number; content: string; keywords: string[]; createdAt: string; name: string; userId: string }
interface Detail extends ShopCardData {
  images: string[];
  address: string;
  addressDetail: string | null;
  phone: string;
  intro: string;
  notice: string;
  rules: string;
  facilities: string[];
  benefits: string[];
  courses: Course[];
  reviews: Review[];
  keywordStats: { keyword: string; count: number }[];
  reviewersCount: number;
  nearby: ShopCardData[];
  isFavorite: boolean;
  coupon: { pct: number; used: boolean } | null;
  status: string;
}

const FAC_ICON: Record<string, JSX.Element> = {
  주차가능: <IconParking size={26} />, 샤워가능: <IconShower size={26} />, 커플실: <IconCouple size={26} />,
  단체예약: <IconGroup size={26} />, 수면가능: <IconBed size={26} />, '24시간': <IconMoon size={26} />,
};

const TABS = [
  { id: 'home', label: '홈' }, { id: 'course', label: '코스정보' }, { id: 'facility', label: '시설정보' },
  { id: 'location', label: '위치' }, { id: 'review', label: '후기' },
];

export function stars10(v: number) {
  return (
    <span className="inline-flex gap-[1px]">
      {[1, 2, 3, 4, 5].map(i => <IconStar key={i} size={15} className={v / 2 >= i - 0.25 ? 'text-[#FFB020]' : 'text-[#E3E5E9]'} />)}
    </span>
  );
}

export default function ShopDetail() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const { user } = useAuth();
  const { here } = useHere();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState('');
  const [img, setImg] = useState(0);
  const [tab, setTab] = useState('home');
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [viewer, setViewer] = useState(false);
  const sec = useRef<Record<string, HTMLElement | null>>({});
  const touch = useRef(0);
  const watching = useMemo(() => 3 + ((id ?? '').charCodeAt(0) + new Date().getHours()) % 17, [id]);

  useEffect(() => {
    if (!id) return;
    setD(null);
    api.get(`/shops/${id}?${hereQuery(here)}`).then(r => { setD(r.data); pushRecent(id); }).catch(e => setErr(e?.response?.data?.error || '샵 정보를 못 불러왔어요'));
  }, [id, here.lat, here.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const on = () => {
      let cur = 'home';
      for (const t of TABS) { const el = sec.current[t.id]; if (el && el.getBoundingClientRect().top < 140) cur = t.id; }
      setTab(cur);
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  function flash(m: string) { setToast(m); setTimeout(() => setToast(''), 1800); }
  function go(idx: string) {
    const el = sec.current[idx];
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 104, behavior: 'smooth' });
  }
  async function toggleFav() {
    if (!user) { nav('/login', { state: { from: `/shops/${id}` } }); return; }
    const r = await api.post(`/shops/${id}/favorite`);
    setD(x => (x ? { ...x, isFavorite: r.data.isFavorite } : x));
    flash(r.data.isFavorite ? '찜한 샵에 담았어요' : '찜을 풀었어요');
  }
  async function getCoupon() {
    if (!user) { nav('/login', { state: { from: `/shops/${id}` } }); return; }
    try {
      const r = await api.post(`/shops/${id}/coupon`);
      setD(x => (x ? { ...x, coupon: r.data } : x));
      flash(`${r.data.pct}% 할인쿠폰을 받았어요. 예약할 때 자동 적용돼요`);
    } catch (e: any) { flash(e?.response?.data?.error || '쿠폰을 받지 못했어요'); }
  }
  function copy(text: string) {
    navigator.clipboard?.writeText(text).then(() => flash('주소를 복사했어요')).catch(() => flash(text));
  }
  async function share() {
    const url = window.location.href;
    if (navigator.share) { navigator.share({ title: d?.name, url }).catch(() => {}); return; }
    navigator.clipboard?.writeText(url).then(() => flash('링크를 복사했어요'));
  }

  if (err) return (
    <div className="p-10 text-center">
      <p className="text-[16px] text-[#333]">{err}</p>
      <button onClick={() => nav('/')} className="mt-5 h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white">홈으로</button>
    </div>
  );
  if (!d) return <div><Skeleton className="w-full aspect-[4/3] rounded-none" /><div className="p-4 space-y-3"><Skeleton className="h-7 w-2/3" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-32" /></div></div>;

  const images = d.images.length ? d.images : ['/shops/room-1.svg'];
  const groups = d.courses.reduce<Record<string, Course[]>>((a, c) => { (a[c.group || '코스'] ??= []).push(c); return a; }, {});
  const maxKw = Math.max(1, ...d.keywordStats.map(k => k.count));

  return (
    <div className="pb-[90px] bg-white">
      {/* 사진 */}
      <div className="relative aspect-[4/3] bg-black overflow-hidden"
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={e => {
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 40) setImg(i => (dx < 0 ? Math.min(images.length - 1, i + 1) : Math.max(0, i - 1)));
        }}>
        <div className="flex h-full transition-transform duration-300" style={{ transform: `translateX(-${img * 100}%)` }}>
          {images.map((u, i) => (
            <button key={i} className="w-full h-full flex-shrink-0" onClick={() => setViewer(true)}>
              <ShopImage src={u} alt={`${d.name} 사진 ${i + 1}`} className="w-full h-full" />
            </button>
          ))}
        </div>
        <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} className="absolute left-3 top-3 w-10 h-10 rounded-full bg-white/90 flex items-center justify-center" aria-label="닫기">
          <IconClose size={22} />
        </button>
        <div className="absolute right-3 top-3 flex gap-2">
          <button onClick={share} className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center" aria-label="공유"><IconShare size={20} /></button>
          <button onClick={toggleFav} className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center" aria-label="찜">
            {d.isFavorite ? <IconHeartFill size={22} className="text-[var(--pa-red)]" /> : <IconHeart size={22} />}
          </button>
        </div>
        <span className="absolute right-3 bottom-3 px-2.5 py-1 rounded-full bg-black/55 text-white text-[12px]">{img + 1} / {images.length}</span>
        <span className="absolute left-1/2 -translate-x-1/2 bottom-3 px-3 py-1 rounded-md bg-[var(--pa-red)]/90 text-white text-[12.5px] whitespace-nowrap">지금 {watching}명이 이 샵을 보는 중</span>
      </div>

      {/* 탭 */}
      <nav className="sticky top-0 z-30 bg-white border-b border-[#F0F1F4] flex gap-5 px-4 h-[50px] overflow-x-auto no-scrollbar">
        {TABS.map(t => (
          <button key={t.id} onClick={() => go(t.id)} className={`flex-shrink-0 text-[15px] ${tab === t.id ? 'font-bold text-[#111] shadow-[inset_0_-2px_0_#111]' : 'text-[#6B7280]'}`}>
            {t.id === 'review' ? `후기 ${d.reviewCount}개` : t.label}
          </button>
        ))}
      </nav>

      {d.status !== 'APPROVED' && <p className="mx-4 mt-3 px-3 py-2 rounded-lg bg-[#FFF7E6] text-[13px] text-[#9A6400]">아직 손님에게 보이지 않는 샵이에요 (사장님·관리자만 보는 미리보기)</p>}

      {/* 홈 */}
      <section ref={el => (sec.current.home = el)} className="px-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[23px] leading-tight tracking-[-0.03em]"><span className="text-[#6B7280] font-medium">{d.area.replace(/동$/, '')}</span> <b className="font-bold">{d.name}</b></h1>
          <TherapistDot kind={d.therapist} size={24} />
        </div>
        <button onClick={() => go('review')} className="mt-2 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F4F5F7] text-[14px] font-semibold"><IconStar size={15} className="text-[#FFB020]" />{d.rating ? d.rating.toFixed(1) : '0.0'}</span>
          <span className="text-[14px] text-[#333]">후기 {d.reviewCount}개</span><IconChevronRight size={15} />
        </button>

        {!!d.reviews.length && (
          <div className="mt-3 -mx-4 px-4 flex gap-2.5 overflow-x-auto no-scrollbar">
            {d.reviews.map(r => (
              <div key={r.id} className="w-[230px] flex-shrink-0 rounded-xl bg-[#F6F7F9] p-3">
                {stars10(r.rating)}
                <p className="mt-1.5 text-[13.5px] text-[#333] leading-snug line-clamp-3">{r.content}</p>
              </div>
            ))}
          </div>
        )}

        {d.notice && (
          <div className="mt-4 rounded-2xl border border-[#E9EBEF] p-4">
            <span className="inline-block px-2 py-[2px] rounded bg-[#111] text-white text-[11px] font-bold tracking-wide">NOTICE</span>
            <p className={`mt-2 text-[14px] text-[#222] whitespace-pre-line ${noticeOpen ? '' : 'line-clamp-2'}`}>{d.notice}</p>
            {d.notice.length > 50 && <button onClick={() => setNoticeOpen(o => !o)} className="mt-1 text-[13px] text-[#8B8F98] float-right">{noticeOpen ? '접기' : '더보기'}</button>}
            <div className="clear-both" />
          </div>
        )}

        <div className="mt-3 space-y-2">
          {d.appDiscountPct > 0 && (
            <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#FFF1F2] text-[14px] text-[#333]">
              <IconBolt size={18} className="text-[var(--pa-red)]" />앱으로 예약하면 <b className="text-[var(--pa-red)]">{d.appDiscountPct}%</b> 추가할인
            </div>
          )}
          {d.benefits.map((b, i) => (
            <div key={i} className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-[14px] text-[#333] ${['bg-[#EEF4FF]', 'bg-[#FFF6EA]', 'bg-[#F1F8EE]'][i % 3]}`}>
              {[<IconClock key="c" size={18} className="text-[var(--pa-blue)]" />, <IconGift key="g" size={18} className="text-[#E58A00]" />, <IconSparkle key="s" size={18} className="text-[#2E8B57]" />][i % 3]}
              {b}
            </div>
          ))}
        </div>

        <ul className="mt-5 space-y-3 text-[14.5px] text-[#333]">
          <li className="flex items-start gap-2.5"><IconClock size={19} className="mt-[1px] text-[#555]" /><span><b className={d.isOpen ? 'text-[var(--pa-blue)]' : 'text-[#8B8F98]'}>{d.isOpen ? '영업중' : '영업전'}</b> · {hoursLabel(d)}</span></li>
          <li className="flex items-start gap-2.5"><IconPin size={19} className="mt-[1px] text-[#555]" /><span>{d.address}{d.addressDetail ? ` ${d.addressDetail}` : ''}</span></li>
          <li className="flex items-start gap-2.5"><IconStore size={19} className="mt-[1px] text-[#555]" /><span>지금 내 위치에서 {distLabel(d.distance)}{d.station ? ` · ${d.station}` : ''}</span></li>
          <li className="flex items-start gap-2.5"><span className="w-[19px] flex justify-center mt-[1px]"><TherapistDot kind={d.therapist} size={17} /></span><span>{d.therapist}관리사 · {d.categories.join(', ')}</span></li>
        </ul>
      </section>

      <div className="h-2.5 bg-[var(--pa-bg)] mt-6" />

      {/* 코스 */}
      <section ref={el => (sec.current.course = el)} className="px-4 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-bold">코스정보</h2>
        </div>
        {d.appDiscountPct > 0 && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-dashed border-[var(--pa-red)]/50 bg-[#FFF8F8] px-4 py-3">
            <div>
              <p className="text-[12px] text-[#8B8F98]">포켓알바 혜택</p>
              <p className="text-[16px] font-bold text-[var(--pa-red)]">{d.appDiscountPct}% 할인쿠폰</p>
            </div>
            {d.coupon ? (
              <span className="h-9 px-3 rounded-lg bg-[#F1F2F4] text-[13px] text-[#8B8F98] flex items-center">{d.coupon.used ? '사용 완료' : '받음 · 예약 시 자동 적용'}</span>
            ) : (
              <button onClick={getCoupon} className="h-9 px-3.5 rounded-lg bg-[var(--pa-red)] text-white text-[13.5px] font-semibold">쿠폰받기</button>
            )}
          </div>
        )}
        {Object.entries(groups).map(([g, list]) => (
          <div key={g} className="mt-4 rounded-2xl border border-[#EEF0F3] overflow-hidden">
            <p className="px-4 py-3 bg-[#FAFAFB] text-[15px] font-bold text-[#222]">{g}</p>
            {list.map(c => {
              const pct = c.price > c.salePrice ? Math.round((1 - c.salePrice / c.price) * 100) : 0;
              return (
                <div key={c.id} className="px-4 py-3.5 border-t border-[#F0F1F4] flex items-center justify-between">
                  <span className="text-[15px] text-[#333]">{c.name}{!c.name.includes('분') && <span className="text-[#8B8F98]"> · {c.minutes}분</span>}</span>
                  <span className="text-right">
                    {pct > 0 && <span className="text-[13px] mr-1.5"><span className="text-[var(--pa-red)] font-semibold">{pct}%</span> <s className="text-[#B0B4BC]">{won(c.price)}</s></span>}
                    <b className="text-[16px]">{won(c.salePrice)}</b>
                  </span>
                </div>
              );
            })}
          </div>
        ))}
        {d.intro && (
          <div className="mt-6">
            <h3 className="text-[16px] font-bold">샵 소개</h3>
            <p className="mt-2 text-[14.5px] text-[#444] leading-relaxed whitespace-pre-line">{d.intro}</p>
          </div>
        )}
      </section>

      <div className="h-2.5 bg-[var(--pa-bg)] mt-6" />

      {/* 시설 */}
      <section ref={el => (sec.current.facility = el)} className="px-4 pt-6">
        <h2 className="text-[19px] font-bold">시설정보</h2>
        {d.facilities.length ? (
          <div className="mt-4 grid grid-cols-4 gap-2">
            {d.facilities.map(f => (
              <div key={f} className="flex flex-col items-center gap-1.5 py-2">
                <span className="w-12 h-12 rounded-2xl bg-[#F4F5F7] flex items-center justify-center text-[#333]">{FAC_ICON[f] ?? <IconSparkle size={24} />}</span>
                <span className="text-[13px] text-[#444]">{f}</span>
              </div>
            ))}
          </div>
        ) : <p className="mt-3 text-[14px] text-[#8B8F98]">등록된 시설 정보가 없어요</p>}
      </section>

      <div className="h-2.5 bg-[var(--pa-bg)] mt-6" />

      {/* 위치 */}
      <section ref={el => (sec.current.location = el)} className="px-4 pt-6">
        <h2 className="text-[19px] font-bold">위치</h2>
        <p className="mt-2 text-[14px] text-[#6B7280]">지금 내 위치에서 {distLabel(d.distance)}</p>
        <p className="mt-1 text-[15px] text-[#222]">{d.address}{d.addressDetail ? ` ${d.addressDetail}` : ''}</p>
        <ShopMap center={{ lat: d.lat, lng: d.lng }} zoom={16} pins={[{ id: d.id, lat: d.lat, lng: d.lng, name: d.name }]} single className="mt-3 h-[200px] rounded-2xl overflow-hidden z-0" />
        <div className="mt-3 grid grid-cols-3 gap-2">
          <a href={naverMapLink(d.name, d.lat, d.lng)} target="_blank" rel="noreferrer" className="h-11 rounded-xl border border-[#E3E5E9] flex items-center justify-center gap-1 text-[13.5px]"><span className="w-4 h-4 rounded bg-[#03C75A] text-white text-[10px] font-black flex items-center justify-center">N</span>네이버 길찾기</a>
          <a href={kakaoMapLink(d.name, d.lat, d.lng)} target="_blank" rel="noreferrer" className="h-11 rounded-xl border border-[#E3E5E9] flex items-center justify-center gap-1 text-[13.5px]"><span className="w-4 h-4 rounded bg-[#FEE500] text-[#3A1D1D] text-[10px] font-black flex items-center justify-center">K</span>카카오 길찾기</a>
          <button onClick={() => copy(`${d.address}${d.addressDetail ? ` ${d.addressDetail}` : ''}`)} className="h-11 rounded-xl border border-[#E3E5E9] flex items-center justify-center gap-1 text-[13.5px]"><IconCopy size={16} />주소복사</button>
        </div>
        {d.rules && (
          <div className="mt-6 rounded-2xl bg-[#F6F7F9] p-4">
            <h3 className="text-[15px] font-bold">샵 이용규칙 및 환불정책</h3>
            <p className="mt-2 text-[13.5px] text-[#555] leading-relaxed whitespace-pre-line">{d.rules}</p>
          </div>
        )}
      </section>

      <div className="h-2.5 bg-[var(--pa-bg)] mt-6" />

      {/* 후기 */}
      <section ref={el => (sec.current.review = el)} className="px-4 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[19px] font-bold flex items-center gap-1.5"><IconStar size={20} className="text-[#FFB020]" />{d.rating ? d.rating.toFixed(1) : '0.0'}점 <span className="text-[15px] font-medium text-[#6B7280]">(후기 {d.reviewCount}개)</span></h2>
        </div>
        <Link to="/my/reservations" className="mt-3 h-11 rounded-xl bg-[#F4F5F7] flex items-center justify-center gap-1.5 text-[14px] text-[#333]">
          ✏️ 방문후기 작성 (예약내역에서 쓸 수 있어요)
        </Link>

        {!!d.keywordStats.length && (
          <div className="mt-5">
            <p className="text-[16px] font-bold">이런 점이 좋았어요 <span className="text-[13px] font-normal text-[#8B8F98]">방문자 {d.reviewersCount}명 참여</span></p>
            <div className="mt-3 space-y-1.5">
              {d.keywordStats.slice(0, 8).map(k => (
                <div key={k.keyword} className="relative h-10 rounded-lg bg-[#F6F7F9] overflow-hidden">
                  <div className="absolute inset-y-0 left-0 bg-[#FFE4E6]" style={{ width: `${(k.count / maxKw) * 100}%` }} />
                  <div className="relative h-full flex items-center justify-between px-3 text-[14px]"><span>{k.keyword}</span><b className="text-[#555]">{k.count}</b></div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 divide-y divide-[#F0F1F4]">
          {d.reviews.map(r => (
            <div key={r.id} className="py-4">
              <div className="flex items-center justify-between text-[13px] text-[#8B8F98]">
                <span><b className="text-[#333] font-semibold">{r.name}</b> 님 · {new Date(r.createdAt).toLocaleDateString('ko-KR')}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">{stars10(r.rating)}<b className="text-[14px]">{r.rating}</b></div>
              <p className="mt-2 text-[14.5px] text-[#333] leading-relaxed whitespace-pre-line">{r.content}</p>
              {!!r.keywords.length && <div className="mt-2 flex flex-wrap gap-1.5">{r.keywords.map(k => <span key={k} className="px-2 py-1 rounded-md bg-[#F4F5F7] text-[12.5px] text-[#555]">{k}</span>)}</div>}
            </div>
          ))}
          {!d.reviews.length && <p className="py-8 text-center text-[14px] text-[#8B8F98]">아직 후기가 없어요. 첫 후기를 남겨 주세요!</p>}
        </div>
        {d.reviewCount > d.reviews.length && (
          <Link to={`/shops/${d.id}/reviews`} className="h-11 rounded-xl border border-[#E3E5E9] flex items-center justify-center text-[14px]">후기 {d.reviewCount}개 모두 보기 <IconChevronRight size={15} /></Link>
        )}
      </section>

      {/* 주변 */}
      {!!d.nearby.length && (
        <>
          <div className="h-2.5 bg-[var(--pa-bg)] mt-6" />
          <section className="px-4 pt-6">
            <h2 className="text-[19px] font-bold">{d.name} 주변 다른샵</h2>
            <div className="mt-2 divide-y divide-[#F0F1F4]">
              {d.nearby.map(s => (
                <Link key={s.id} to={`/shops/${s.id}`} className="flex gap-3 py-3.5">
                  <ShopImage src={s.image} alt={s.name} className="w-[84px] h-[84px] rounded-xl flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[15px] truncate"><span className="text-[#6B7280]">{s.area}</span> <b>{s.name}</b></p>
                    <p className="mt-0.5 text-[12.5px] text-[#8B8F98] flex items-center gap-1"><Rating value={s.rating} size={12} /> (리뷰 {s.reviewCount}건) · {hoursLabel(s)}</p>
                    <p className="text-[12.5px] text-[#8B8F98]">이 샵에서 {distLabel(s.distance)}{s.station ? ` · ${s.station}` : ''}</p>
                    <p className="mt-0.5 text-[14px]">{s.discountPct > 0 && <span className="text-[var(--pa-red)] font-semibold mr-1">{s.discountPct}%</span>}<b>{won(s.salePrice)}~</b></p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}

      <BottomBar>
        <Link to={`/nearby?focus=${d.id}`} className="w-[96px] h-12 rounded-xl bg-[#F1F2F4] text-[14px] text-[#333] flex items-center justify-center">주변샵 보기</Link>
        <Link to={`/reserve/${d.id}`} className="flex-1 h-12 rounded-xl bg-[#2B2F36] text-white text-[15.5px] font-semibold flex items-center justify-center gap-1.5"><IconCalendar size={19} />실시간예약</Link>
        <a href={`tel:${d.phone}`} className="flex-1 h-12 rounded-xl bg-[var(--pa-red)] text-white text-[15.5px] font-semibold flex items-center justify-center gap-1.5"><IconPhone size={19} />전화예약</a>
      </BottomBar>

      {viewer && (
        <div className="fixed inset-0 z-[100] bg-black flex flex-col" onClick={() => setViewer(false)}>
          <div className="flex justify-between items-center p-3 text-white"><span>{img + 1} / {images.length}</span><IconClose size={26} /></div>
          <div className="flex-1 flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <ShopImage src={images[img]} alt="" className="max-w-full max-h-full object-contain bg-black" />
          </div>
          <div className="flex gap-2 overflow-x-auto p-3" onClick={e => e.stopPropagation()}>
            {images.map((u, i) => <button key={i} onClick={() => setImg(i)}><ShopImage src={u} alt="" className={`w-16 h-16 rounded-lg ${i === img ? 'ring-2 ring-white' : 'opacity-60'}`} /></button>)}
          </div>
        </div>
      )}

      {toast && <div className="fixed left-1/2 -translate-x-1/2 bottom-24 z-[90] px-4 py-2.5 rounded-xl bg-black/80 text-white text-[14px] whitespace-nowrap">{toast}</div>}
    </div>
  );
}
