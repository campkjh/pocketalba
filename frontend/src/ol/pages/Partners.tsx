// 제휴업체: 목록(종류 칩·지도 보기) → 상세(사진·특징·이용 안내·지도·ViP 후기) → 문의하기(부장)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import ShopMap, { MapPin } from '../../shop/ShopMap';
import { fmtDist, hereQuery, useHere, type ShopCardData } from '../../shop/lib';
import { naverMapLink } from '../../shop/ShopMap';
import * as Ic from '../icons';
import { ago, BgVideo, Chip, Empty, errMsg, IMG, Img, OlHeader, SectionTitle, Sheet, Stars, VipBadge } from '../ui';
import { callManager, StatusDot, type Manager } from './Managers';
import { applyMF, MassageBar, MF0, type MF } from './MassageFilter';

const NIGHT = ['룸', '텐카페', '하이퍼', '퍼블릭', '쩜오', '텐프로', '일프로', '바', '라운지', '마사지'];
// 261214 사장: 전체 → 추천업장, 노래방 뺌, 하이퍼·텐카는 룸 안 종류로
const ROOM_TYPES = ['룸', '텐카페', '하이퍼', '퍼블릭', '쩜오', '텐프로', '일프로'];
const CATS: { key: string; label: string; match: (t: string) => boolean }[] = [
  { key: '', label: '추천업장', match: t => t !== '노래방' },
  { key: 'room', label: '룸', match: t => ROOM_TYPES.includes(t) },
  { key: 'bar', label: '바·라운지', match: t => t === '바' || t === '라운지' },
  { key: 'massage', label: '마사지', match: t => t === '마사지' || t === '스파' },
];
// 지역: 강남(강남·서초) / 강동(송파·강동·광진) / 강서(한강 남서쪽) / 강북(나머지 서울) / 서울외
const ZONES = ['강남', '강동', '강서', '강북', '서울외'] as const;
const GANGSEO = ['강서구', '양천구', '영등포구', '구로구', '금천구', '관악구', '동작구'];
export const zoneOf = (s: { region?: string; district: string }): (typeof ZONES)[number] => {
  if (s.region && s.region !== '서울') return '서울외';
  if (['강남구', '서초구'].includes(s.district)) return '강남';
  if (['송파구', '강동구', '광진구'].includes(s.district)) return '강동';
  if (GANGSEO.includes(s.district)) return '강서';
  return '강북';
};
// 룸 종류: 대표 종류(하이퍼·텐카페)나 종류 목록(퍼블릭·쩜오·텐프로·일프로)에서
const ROOM_KINDS = ['퍼블릭', '하퍼', '쩜오', '텐카', '텐프로', '일프로'] as const;
const roomKindOf = (s: { mainType: string; categories: string[] }) => {
  const all = [s.mainType, ...s.categories];
  if (all.includes('하이퍼') || all.includes('하퍼')) return '하퍼';
  if (all.includes('텐카페') || all.includes('텐카')) return '텐카';
  return ROOM_KINDS.find(k => all.includes(k)) ?? null;
};

// 업장 태그: 24시간 + 시설(발렛·VIP룸·법인 증빙…) — 카드·상세 공통
export const shopTags = (s: { is24h: boolean; facilities?: string[] }) => [...(s.is24h ? ['24시간'] : []), ...(s.facilities ?? [])].slice(0, 5);
const openLabel = (s: { isOpen: boolean; openTime: string }) => (s.isOpen ? '' : `영업 전 · ${s.openTime} 오픈`);

const five = (r10: number) => Math.round((r10 / 2) * 10) / 10;

function useFav() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [favs, setFavs] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (!user) return;
    api.get('/shops/my/favorites').then(r => setFavs(new Set((r.data.shops ?? r.data ?? []).map((s: { id: string }) => s.id)))).catch(() => {});
  }, [user]);
  async function toggle(id: string) {
    if (!user) { nav('/login'); return; }
    const on = favs.has(id);
    setFavs(p => { const n = new Set(p); if (on) n.delete(id); else n.add(id); return n; });
    try { await api.post(`/shops/${id}/favorite`); } catch { setFavs(p => { const n = new Set(p); if (on) n.add(id); else n.delete(id); return n; }); }
  }
  return { favs, toggle };
}

export function PartnerCard({ s, fav, onFav, dist }: { s: ShopCardData; fav: boolean; onFav: () => void; dist?: boolean }) {
  return (
    <article className="ol-press-card ol-fade-in py-6">
      <Link to={`/partners/${s.id}`} className="block relative aspect-[16/9] rounded-[4px] overflow-hidden">
        <Img src={s.image} alt={`${s.name} 내부`} className={`w-full h-full ${s.isOpen ? '' : 'ol-lights-off'}`} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {!s.isOpen && <span className="absolute left-3 top-3 h-[22px] px-2 rounded-[3px] bg-black/60 text-[11px] text-white/60 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-white/35" />{openLabel(s)}</span>}
        {s.isOpen && <span className="absolute left-3 top-3 h-[22px] px-2 rounded-[3px] bg-black/55 backdrop-blur text-[11px] text-[var(--ol-green)] flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ol-green)]" />영업중</span>}
      </Link>
      <div className="pt-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/partners/${s.id}`} className="min-w-0">
            <p className="flex items-center gap-1.5"><b className="text-[17px] font-semibold truncate">{s.name}</b>{s.isPremium && <VipBadge />}</p>
            <p className="mt-1 text-[13px] text-[var(--ol-sub)]">{s.mainType}{s.categories.length > 1 && ` · ${s.categories.filter(c => c !== s.mainType).slice(0, 2).join(' · ')}`}</p>
          </Link>
          <button onClick={onFav} className="p-1 -mr-1 text-[var(--ol-gold)]" aria-label={fav ? '관심 업장 빼기' : '관심 업장 담기'}>{fav ? <Ic.BookmarkFill size={22} /> : <Ic.Bookmark size={22} />}</button>
        </div>
        <p className="mt-2 flex items-center gap-3 text-[13px] text-[var(--ol-sub)]">
          <span className="flex items-center gap-1"><Ic.Star size={13} className="text-[var(--ol-gold)]" /><b className="text-[var(--ol-text)] font-semibold">{s.rating ? five(s.rating).toFixed(1) : '신규'}</b>{s.reviewCount > 0 && <span>({s.reviewCount})</span>}</span>
          <span className="flex items-center gap-1 min-w-0"><Ic.Pin size={14} className="text-[var(--ol-gold)]" /><span className="truncate">{s.district} {s.area}</span></span>
          {dist && s.distance != null && <span className="text-[var(--ol-gold)] flex-shrink-0">내 위치에서 {fmtDist(s.distance)}</span>}
        </p>
        {shopTags(s).length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">{shopTags(s).map(t => <span key={t} className={`ol-tag ${t === '24시간' ? 'ol-tag-gold' : ''}`}>{t}</span>)}</div>
        )}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <Link to={`/partners/${s.id}#reviews`} className="h-[42px] ol-btn-line text-[13.5px] flex items-center justify-center gap-1.5"><Ic.StarLine size={16} />ViP 리뷰/평점</Link>
          <a href={s.phone ? `tel:${s.phone}` : `/managers?shopId=${s.id}`} className="h-[42px] ol-btn-gold text-[13.5px] flex items-center justify-center gap-1.5"><Ic.Phone size={16} />전화 문의</a>
        </div>
      </div>
    </article>
  );
}

export default function Partners() {
  const [sp, setSp] = useSearchParams();
  const cat = CATS.some(c => c.key === sp.get('cat')) ? sp.get('cat')! : '';
  const zone = sp.get('zone') ?? '';
  const kind = cat === 'room' ? sp.get('kind') ?? '' : '';
  const view = sp.get('view') === 'map' ? 'map' : 'list';
  const { here, locate } = useHere();
  const [rk, setRk] = useState(0);
  const [finding, setFinding] = useState(false);
  useEffect(() => { if (finding) { setRk(k => k + 1); setFinding(false); } }, [here.lat, here.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  function findMe() { if (here.real) setRk(k => k + 1); else setFinding(true); locate(); }
  const [all, setAll] = useState<ShopCardData[] | null>(null);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'recommend' | 'rating' | 'distance'>('recommend');
  const [sel, setSel] = useState<string | null>(null);
  const { favs, toggle } = useFav();
  const [mf, setMf] = useState<MF>(MF0);
  useEffect(() => { if (cat !== 'massage') setMf(MF0); }, [cat]);

  useEffect(() => {
    const p = new URLSearchParams(hereQuery(here, 'MALE'));
    p.set('limit', '300'); p.set('sort', sort);
    api.get(`/shops?${p}`).then(r => setAll(r.data.shops)).catch(() => setAll([]));
  }, [here.lat, here.lng, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    const c = CATS.find(x => x.key === cat) ?? CATS[0];
    const k = q.trim();
    let l = (all ?? []).filter(s => c.match(s.mainType));
    if (zone) l = l.filter(s => zoneOf(s) === zone);
    if (kind) l = l.filter(s => roomKindOf(s) === kind);
    if (k) l = l.filter(s => `${s.name} ${s.area} ${s.district} ${s.mainType} ${s.categories.join(' ')}`.includes(k));
    if (cat === 'massage') l = applyMF(l, mf);
    // 추천업장: 프리미엄 → 유흥 제휴업장 먼저
    if (!cat && sort === 'recommend') l = [...l].sort((a, b) => Number(!!b.isPremium) - Number(!!a.isPremium) || Number(NIGHT.includes(b.mainType)) - Number(NIGHT.includes(a.mainType)));
    return l;
  }, [all, cat, zone, kind, q, sort, mf]);

  const pins: MapPin[] = list.map(s => ({ id: s.id, lat: s.lat, lng: s.lng, name: s.name, img: s.image, closed: !s.isOpen, sub: here.real ? fmtDist(s.distance) : null }));
  const selShop = list.find(s => s.id === sel);
  // 지도 높이 = 지도 위쪽부터 아래 탭바 위까지(필터 줄 수가 바뀌어도 맞춤) — 넘치면 아래 카드가 탭바에 가림(261212)
  const mapBox = useRef<HTMLDivElement>(null);
  const [mapTop, setMapTop] = useState(240);
  useEffect(() => {
    if (view !== 'map') return;
    const fit = () => { const el = mapBox.current; if (el) setMapTop(Math.round(el.getBoundingClientRect().top + window.scrollY)); };
    const r = requestAnimationFrame(fit);
    window.addEventListener('resize', fit);
    return () => { cancelAnimationFrame(r); window.removeEventListener('resize', fit); };
  }, [view, cat, zone, kind]);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k === 'cat') n.delete('kind'); setSp(n, { replace: true }); };

  return (
    <div>
      <OlHeader />
      {view === 'list' && (
        <section className="relative h-[170px] overflow-hidden">
          <BgVideo src="video/partners.mp4" poster="partners-hero.jpg" className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/75 to-[#09090b]/10" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#09090b] to-transparent" />
          <div className="relative px-5 pt-8">
            <p className="ol-serif text-[12px] tracking-[.34em] text-[var(--ol-gold)]">PARTNERS</p>
            <h1 className="mt-1.5 ol-serif-kr text-[25px] font-semibold">제휴업체</h1>
            <p className="mt-1 text-[13px] text-[var(--ol-sub)]">밤의천하가 엄선한 프리미엄 업장</p>
          </div>
        </section>
      )}
      {/* 검색·분류 줄: 목록에선 스크롤 따라 같이 올라감(고정 X, 261215 대표) · 지도에선 고정 */}
      <div className={`${view === 'map' ? 'sticky top-[60px] z-30 bg-[#09090b]/95 backdrop-blur-md' : 'relative bg-[#09090b]'} pt-3 pb-3`}>
        <div className="px-4 flex gap-2">
          <label className="flex-1 h-[44px] rounded-[4px] bg-[#131316] border border-[var(--ol-line2)] flex items-center gap-2 px-3.5">
            <Ic.Search size={18} className="text-[var(--ol-mute)]" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="업장명 · 지역 검색" className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-[#5d5952]" />
          </label>
        </div>
        <div className="mt-3 px-4 flex gap-2 ol-scroll-x">
          {CATS.map(c => <Chip key={c.key} on={cat === c.key} onClick={() => set('cat', c.key)}>{c.label}</Chip>)}
        </div>
        {/* 지역(다시 누르면 풀림) */}
        <div className="mt-2.5 mx-4 grid grid-cols-5 border-b border-[var(--ol-line2)]">
          {ZONES.map(z => (
            <button key={z} onClick={() => set('zone', zone === z ? '' : z)} aria-pressed={zone === z}
              className={`relative h-[36px] text-[13px] transition-colors ${zone === z ? 'text-[var(--ol-gold)] font-semibold ol-tab-on' : 'text-[var(--ol-mute)]'}`}>{z}</button>
          ))}
        </div>
        {cat === 'room' && (
          <div className="mt-2.5 px-4 flex gap-1.5 ol-scroll-x">
            {ROOM_KINDS.map(r => (
              <button key={r} onClick={() => set('kind', kind === r ? '' : r)} aria-pressed={kind === r}
                className={`flex-shrink-0 h-[28px] px-3 rounded-full text-[12px] border transition-colors ${kind === r ? 'border-[var(--ol-gold)] text-[var(--ol-gold)] bg-[var(--ol-gold)]/10' : 'border-[var(--ol-line2)] text-[var(--ol-sub)]'}`}>{r}</button>
            ))}
          </div>
        )}
        {cat === 'massage' && <MassageBar f={mf} setF={setMf} sort={sort} setSort={setSort} all={(all ?? []).filter(s => s.mainType === '마사지' || s.mainType === '스파')} />}
      </div>

      {view === 'map' ? (
        <div className="relative">
          <div ref={mapBox} className="ol-map-dark min-h-[360px]" style={{ height: `calc(100svh - ${mapTop}px - 74px - env(safe-area-inset-bottom))` }}>
            <ShopMap center={{ lat: here.lat, lng: here.lng }} zoom={13} pins={pins} selectedId={sel} me={here.real ? here : null} onSelect={setSel} recenterKey={rk} className="w-full h-full" />
          </div>
          <button onClick={findMe} className="absolute right-3 top-3 z-[500] h-[28px] px-2.5 bg-black/75 backdrop-blur border border-[var(--ol-line)] text-[11.5px] text-[var(--ol-gold)] flex items-center gap-1" aria-label="내 위치로 찾기">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.2" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
            {finding ? '찾는 중…' : '내 위치로 찾기'}
          </button>
          {selShop && (
            <div className="fixed inset-x-0 mx-auto w-[calc(100%-24px)] max-w-[456px] bottom-[calc(132px+env(safe-area-inset-bottom))] z-[61] ol-fade-in">
              <Link to={`/partners/${selShop.id}`} className="ol-card-gold flex gap-3 p-3 bg-[#111114]">
                <Img src={selShop.image} alt={selShop.name} className={`w-[86px] h-[86px] rounded-[4px] flex-shrink-0 ${selShop.isOpen ? '' : 'ol-lights-off'}`} />
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="flex items-center gap-1.5"><b className="text-[16px] font-semibold truncate">{selShop.name}</b>{selShop.isPremium && <VipBadge />}</p>
                  <p className="mt-1 text-[12.5px] text-[var(--ol-sub)]">{selShop.mainType} · {selShop.district} {selShop.area}{here.real && selShop.distance != null && <b className="ml-1.5 font-semibold text-[var(--ol-gold)]">· {fmtDist(selShop.distance)}</b>}</p>
                  <p className="mt-1.5 flex items-center gap-1 text-[12.5px]"><Ic.Star size={12} className="text-[var(--ol-gold)]" />{selShop.rating ? five(selShop.rating).toFixed(1) : '신규'}{!selShop.isOpen && <span className="ml-2 text-white/45">{openLabel(selShop)}</span>}</p>
                </div>
                <Ic.Next size={18} className="self-center text-[var(--ol-gold)]" />
              </Link>
            </div>
          )}
          <p className="absolute left-3 top-3 z-[500] h-[28px] px-2.5 rounded-[4px] bg-black/70 text-[11.5px] text-[var(--ol-gold)] flex items-center border border-[var(--ol-line)]">업장 {list.length}곳</p>
        </div>
      ) : (
        <div className="px-4 pb-24">
          <div className="flex items-center justify-between py-1">
            <p className="text-[13px] text-[var(--ol-sub)]">총 <b className="text-[var(--ol-gold)]">{list.length}</b>곳</p>
            <div className="flex gap-3 text-[13px]">
              {([['recommend', '추천순'], ['rating', '평점순'], ['distance', '가까운순']] as const).map(([k, l]) => (
                <button key={k} onClick={() => setSort(k)} className={sort === k ? 'text-[var(--ol-gold)] font-semibold' : 'text-[var(--ol-mute)]'}>{l}</button>
              ))}
            </div>
          </div>
          {all == null ? (
            <div className="mt-3 space-y-4">{[0, 1].map(i => <div key={i} className="ol-card h-[300px] animate-pulse" />)}</div>
          ) : list.length === 0 ? (
            <Empty text="조건에 맞는 업장이 없어요" sub="다른 종류나 검색어로 찾아보세요" />
          ) : (
            <div className="mt-3 ol-list">
              {list.map(s => <PartnerCard key={s.id} s={s} fav={favs.has(s.id)} onFav={() => toggle(s.id)} dist={here.real} />)}
            </div>
          )}
        </div>
      )}
      <button onClick={() => { setSel(null); set('view', view === 'map' ? '' : 'map'); window.scrollTo({ top: 0 }); }} className="ol-float-btn">
        {view === 'map' ? <><Ic.List size={18} />목록으로 보기</> : <><Ic.MapIcon size={18} />지도로 보기</>}
      </button>
    </div>
  );
}

// ── 상세 ─────────────────────────────────────────────────────────────────────

interface Review { id: string; rating: number; content: string; createdAt: string; name: string; tier: string | null; scores: { service: number | null; condition: number | null; satisfy: number | null } }
interface Detail extends ShopCardData {
  images: string[]; address: string; addressDetail: string | null; phone: string; intro: string; notice: string; rules: string;
  facilities: string[]; benefits: string[]; reviews: Review[]; isFavorite: boolean;
  subScores: { service: number | null; condition: number | null; satisfy: number | null }; managerCount: number;
}

const FEATURE_ICON: Record<string, (p: { size?: number }) => JSX.Element> = {
  프리미엄: Ic.Diamond, '발렛 가능': Ic.Car, 발렛: Ic.Car, 주차가능: Ic.Car, 'VIP룸': Ic.Sofa, 단체예약: Ic.Sofa, 커플실: Ic.Sofa,
  '전담 의전': Ic.Tuxedo, '법인 증빙': Ic.DocCheck, 샤워가능: Ic.Spark, 프라이빗: Ic.Lock, 위스키: Ic.Glass,
};

export function PartnerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState('');
  const [idx, setIdx] = useState(0);
  const [fav, setFav] = useState(false);
  const [write, setWrite] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const [mgrs, setMgrs] = useState<Manager[] | null>(null);
  useEffect(() => { setMgrs(null); api.get(`/managers?shopId=${id}`).then(r => setMgrs(r.data.fallback ? [] : r.data.managers)).catch(() => setMgrs([])); }, [id]);
  const load = () => api.get(`/shops/${id}`).then(r => { setD(r.data); setFav(r.data.isFavorite); }).catch(e => setErr(errMsg(e, '업장을 찾을 수 없어요')));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (d && window.location.hash === '#reviews') setTimeout(() => document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }), 200);
  }, [d]);

  if (err) return <div><OlHeader back title="제휴업체" /><Empty text={err} action={<Link to="/partners" className="h-[44px] px-6 ol-btn-line text-[14px] inline-flex items-center">목록으로</Link>} /></div>;
  if (!d) return <div><OlHeader back title="" /><div className="aspect-[4/3] bg-[#141417] animate-pulse" /></div>;

  const imgs = d.images.length ? d.images : [d.image ?? IMG('venue-1.jpg')];
  const features = [...(d.isPremium ? ['프리미엄'] : []), ...d.facilities].slice(0, 4);
  const r5 = d.rating ? five(d.rating) : 0;
  const hours = d.is24h ? '24시간 영업' : `${d.openTime} ~ ${d.closeTime}`;

  async function toggleFav() {
    if (!user) { nav('/login'); return; }
    setFav(f => !f);
    try { await api.post(`/shops/${d!.id}/favorite`); } catch { setFav(f => !f); }
  }

  return (
    <div className="pb-[calc(96px+env(safe-area-inset-bottom))]">
      <OlHeader back title={d.name} right={<button onClick={toggleFav} className="p-1 text-[var(--ol-gold)]" aria-label="관심 업장">{fav ? <Ic.BookmarkFill size={22} /> : <Ic.Bookmark size={22} />}</button>} />
      {/* 사진 */}
      <div className="relative">
        <div ref={scroller} className="flex overflow-x-auto snap-x snap-mandatory ol-scroll-x" onScroll={e => { const el = e.currentTarget; setIdx(Math.round(el.scrollLeft / el.clientWidth)); }}>
          {imgs.map((src, i) => <Img key={i} src={src} alt={`${d.name} 사진 ${i + 1}`} className={`w-full flex-shrink-0 aspect-[4/3] snap-center ${d.isOpen ? '' : 'ol-lights-off'}`} />)}
        </div>
        {!d.isOpen && <span className="absolute left-3 bottom-3 h-[24px] px-2.5 rounded-[3px] bg-black/60 text-[12px] text-white/65 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-white/35" />{openLabel(d)}</span>}
        <span className="absolute right-3 bottom-3 h-[24px] px-2.5 rounded-[3px] bg-black/60 text-[12px] flex items-center">{idx + 1} / {imgs.length}</span>
      </div>

      <section className="px-5 pt-5">
        <div className="flex items-center gap-2"><h1 className="ol-serif-kr text-[24px] font-semibold">{d.name}</h1>{d.isPremium && <VipBadge />}</div>
        <p className="mt-1.5 text-[13.5px] text-[var(--ol-sub)]">{d.mainType} · {d.district} {d.area}</p>
        <p className="mt-2 flex items-center gap-2 text-[14px]"><Stars value={r5} size={15} /><b>{r5 ? r5.toFixed(1) : '신규'}</b><span className="text-[var(--ol-mute)]">후기 {d.reviewCount}</span></p>
        {shopTags(d).length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{shopTags(d).map(t => <span key={t} className={`ol-tag ${t === '24시간' ? 'ol-tag-gold' : ''}`}>{t}</span>)}</div>}
        {d.intro && <p className="mt-4 text-[14.5px] leading-[1.7] text-[#d9d3c8] whitespace-pre-line">{d.intro}</p>}
      </section>

      {/* 소속 부장 — 옆으로 촤라락 */}
      {mgrs && mgrs.length > 0 && (
        <section className="pt-8">
          <div className="px-5 flex items-end justify-between">
            <div><p className="ol-eyebrow">MANAGERS</p><p className="mt-1.5 ol-serif-kr text-[18px]">소속 부장 <span className="text-[var(--ol-gold)]">{mgrs.length}</span></p></div>
            <Link to={`/managers?shopId=${d.id}`} className="text-[12.5px] text-[var(--ol-gold)] flex items-center gap-0.5">전체 보기<Ic.Next size={13} /></Link>
          </div>
          <div className="mt-4 px-5 scroll-px-5 flex gap-3 ol-scroll-x snap-x ol-cascade after:content-[''] after:w-px after:flex-shrink-0">
            {mgrs.map((m, i) => (
              <div key={m.id} style={{ animationDelay: `${i * 90}ms` }} className="snap-start w-[132px] flex-shrink-0">
                <Link to={`/managers/${m.id}`} className="block relative">
                  <Img src={m.photoUrl} alt={m.name} className="w-[132px] h-[164px] rounded-[4px]" />
                  {m.isRecommended && <span className="absolute left-1.5 top-1.5 h-[18px] px-1.5 bg-black/70 text-[10px] font-bold tracking-wider text-[var(--ol-gold)] flex items-center">추천</span>}
                </Link>
                <p className="mt-2 text-[14.5px] font-semibold">{m.name}</p>
                <div className="mt-0.5"><StatusDot s={m.status} /></div>
                <button onClick={() => callManager(m.id)} className="mt-2 w-full h-[34px] ol-btn-line text-[12.5px] flex items-center justify-center gap-1"><Ic.Phone size={14} />전화</button>
              </div>
            ))}
          </div>
        </section>
      )}

      <AiAnalysis shopId={d.id} />

      {features.length > 0 && (
        <section className="px-5 pt-6">
          <div className="grid grid-cols-4 gap-2">
            {features.map(f => {
              const Icon = FEATURE_ICON[f] ?? Ic.Spark;
              return (
                <div key={f} className="flex flex-col items-center text-center">
                  <span className="w-[54px] h-[54px] ol-tile-r border border-[var(--ol-gold)]/25 flex items-center justify-center text-[var(--ol-gold)]"><Icon size={24} /></span>
                  <span className="mt-1.5 text-[12px] text-[var(--ol-sub)]">{f}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {d.benefits.length > 0 && (
        <section className="px-5 pt-6">
          <div className="ol-card-gold p-4">
            <p className="text-[12px] tracking-[.2em] text-[var(--ol-gold)] font-semibold">MEMBER BENEFIT</p>
            <ul className="mt-2 space-y-1.5">{d.benefits.map(b => <li key={b} className="flex gap-2 text-[14px]"><Ic.Check size={16} className="text-[var(--ol-gold)] mt-0.5 flex-shrink-0" />{b}</li>)}</ul>
          </div>
        </section>
      )}

      <section className="px-5 pt-8">
        <SectionTitle ko="이용 안내" />
        <dl className="mt-3 ol-list">
          {([
            [Ic.Clock, '영업시간', hours],
            [Ic.Pin, '위치', `${d.address}${d.addressDetail ? ` ${d.addressDetail}` : ''}${d.station ? `\n${d.station}` : ''}`],
            [Ic.Info, '이용정보', d.notice || d.rules || '부장을 통해 예약 후 방문해 주세요'],
          ] as const).map(([Icon, k, v]) => (
            <div key={k} className="flex gap-3 px-4 py-3.5">
              <Icon size={18} className="text-[var(--ol-gold)] mt-0.5 flex-shrink-0" />
              <dt className="w-[60px] flex-shrink-0 text-[13.5px] text-[var(--ol-sub)]">{k}</dt>
              <dd className="flex-1 text-[13.5px] leading-relaxed whitespace-pre-line">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 ol-map-dark h-[170px] rounded-[4px] overflow-hidden border border-[var(--ol-line2)]">
          <ShopMap center={{ lat: d.lat, lng: d.lng }} zoom={16} pins={[{ id: d.id, lat: d.lat, lng: d.lng, name: d.name }]} single className="w-full h-full" />
        </div>
        <a href={naverMapLink(d.name, d.lat, d.lng)} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[13px] text-[var(--ol-gold)]">네이버 지도에서 길찾기 <Ic.Next size={14} /></a>
      </section>

      {/* ViP 후기 */}
      <section id="reviews" className="px-5 pt-10 scroll-mt-16">
        <SectionTitle en="VIP REVIEW" ko="ViP 리뷰 / 평점" right={<button onClick={() => (user ? setWrite(true) : nav('/login'))} className="text-[13px] text-[var(--ol-gold)] flex items-center gap-1"><Ic.Pencil size={15} />후기 쓰기</button>} />
        <div className="mt-4 ol-card-gold p-5 flex gap-5 items-center">
          <div className="text-center w-[96px] flex-shrink-0">
            <p className="ol-serif text-[40px] font-semibold leading-none ol-gold-text">{r5 ? r5.toFixed(1) : '-'}</p>
            <p className="mt-1 text-[12px] text-[var(--ol-mute)]">/ 5.0</p>
            <div className="mt-2"><Stars value={r5} size={12} /></div>
          </div>
          <div className="flex-1 space-y-2.5">
            {([['서비스', d.subScores.service], ['컨디션', d.subScores.condition], ['만족도', d.subScores.satisfy]] as const).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2.5 text-[12.5px]">
                <span className="w-[44px] text-[var(--ol-sub)]">{k}</span>
                <span className="flex-1 h-[5px] rounded-full bg-white/8 overflow-hidden bg-[#26252a]"><span className="block h-full rounded-full bg-[var(--ol-gold)]" style={{ width: `${((v ?? r5) / 5) * 100}%` }} /></span>
                <b className="w-[26px] text-right font-semibold">{(v ?? r5 ?? 0).toFixed(1)}</b>
              </div>
            ))}
          </div>
        </div>
        {d.reviews.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-[var(--ol-sub)]">아직 후기가 없어요. 첫 후기를 남겨 주세요.</p>
        ) : (
          <ul className="mt-2">
            {d.reviews.map(r => (
              <li key={r.id} className="py-4 border-b border-[var(--ol-line2)] last:border-0">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1.5 text-[14px] font-semibold">{r.name}{r.tier && <VipBadge tier={r.tier} />}</p>
                  <span className="text-[12px] text-[var(--ol-mute)]">{ago(r.createdAt)}</span>
                </div>
                <div className="mt-1"><Stars value={r.rating / 2} size={12} /></div>
                <p className="mt-2 text-[14px] leading-[1.65] text-[#d9d3c8] whitespace-pre-line">{r.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 아래 고정 */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-[#0b0b0d]/95 backdrop-blur-md border-t border-[var(--ol-line)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <a href={`tel:${d.phone}`} className="h-[56px] w-full ol-btn-gold text-[16px] flex items-center justify-center gap-2">
          <Ic.Phone size={20} />전화 문의 <span className="text-[13px] font-semibold opacity-75">(예약 · 안내)</span>
        </a>
      </div>
      <ReviewSheet open={write} onClose={() => setWrite(false)} shopId={d.id} onDone={() => { setWrite(false); load(); }} />
    </div>
  );
}

// ── 업장 AI 분석(Gemini) — 열면 한 번 불러옴, 막대 점수·좋은 점·참고할 점·추천 자리 ──
interface Ai { headline: string; summary: string; scores: { label: string; score: number }[]; strengths: string[]; cautions: string[]; bestFor: string[]; tip: string; basedOn: number }
function AiAnalysis({ shopId }: { shopId: string }) {
  const [a, setA] = useState<Ai | null>(null);
  const [err, setErr] = useState('');
  const [go, setGo] = useState(false);
  const box = useRef<HTMLElement>(null);
  // 화면에 들어올 때 불러옴(스크롤 안 하면 호출 안 함)
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setGo(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => { if (go) api.get(`/shops/${shopId}/ai`).then(r => setA(r.data)).catch(e => setErr(errMsg(e, 'AI 분석을 불러오지 못했어요'))); }, [go, shopId]);
  return (
    <section ref={box} className="px-5 pt-10">
      <div className="flex items-center gap-2">
        <p className="ol-eyebrow">밤의천하 AI INSIGHT</p>
        <span className="h-[18px] px-1.5 text-[10px] tracking-wider text-[var(--ol-gold)] border border-[var(--ol-gold)]/45 flex items-center">AI</span>
      </div>
      <p className="mt-1.5 ol-serif-kr text-[18px]">업장 AI 분석</p>
      <div className="mt-4 relative overflow-hidden p-5 border border-[var(--ol-gold)]/30 bg-[linear-gradient(160deg,rgba(216,183,126,.07),rgba(255,255,255,.01)_55%)]">
        {err ? <p className="text-[13.5px] text-[var(--ol-sub)]">{err}</p> : !a ? (
          <div className="space-y-3">
            <p className="text-[12.5px] text-[var(--ol-gold)] flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ol-gold)] animate-pulse" />후기와 업장 정보를 읽는 중…</p>
            {[90, 70, 80].map(w => <div key={w} className="h-[12px] bg-white/[.06] animate-pulse" style={{ width: `${w}%` }} />)}
          </div>
        ) : (
          <div className="ol-fade-in">
            <p className="ol-serif-kr text-[19px] leading-snug ol-gold-text">“{a.headline}”</p>
            <p className="mt-3 text-[14px] leading-[1.75] text-[#d9d3c8]">{a.summary}</p>
            {a.scores.length > 0 && (
              <div className="mt-5 space-y-3">
                {a.scores.map(s => (
                  <div key={s.label} className="flex items-center gap-3 text-[12.5px]">
                    <span className="w-[70px] text-[var(--ol-sub)]">{s.label}</span>
                    <span className="flex-1 h-[3px] bg-white/10 overflow-hidden"><span className="block h-full bg-[var(--ol-gold)] ol-ai-bar" style={{ width: `${s.score}%` }} /></span>
                    <b className="w-[26px] text-right font-semibold text-[var(--ol-gold)]">{s.score}</b>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-6 grid grid-cols-1 gap-5">
              {a.strengths.length > 0 && <div><p className="text-[11px] tracking-[.22em] text-[var(--ol-gold)]">STRENGTHS</p><ul className="mt-2 space-y-1.5">{a.strengths.map(t => <li key={t} className="flex gap-2 text-[13.5px]"><Ic.Check size={15} className="text-[var(--ol-gold)] mt-0.5 flex-shrink-0" />{t}</li>)}</ul></div>}
              {a.cautions.length > 0 && <div><p className="text-[11px] tracking-[.22em] text-white/45">NOTE</p><ul className="mt-2 space-y-1.5">{a.cautions.map(t => <li key={t} className="flex gap-2 text-[13.5px] text-[var(--ol-sub)]"><Ic.Info size={15} className="mt-0.5 flex-shrink-0" />{t}</li>)}</ul></div>}
            </div>
            {a.bestFor.length > 0 && <div className="mt-5 flex flex-wrap gap-1.5">{a.bestFor.map(t => <span key={t} className="ol-tag ol-tag-gold">#{t}</span>)}</div>}
            {a.tip && <p className="mt-5 pt-4 border-t border-white/10 text-[13px] leading-relaxed text-[var(--ol-sub)]"><b className="text-[var(--ol-gold)] font-semibold mr-1.5">TIP</b>{a.tip}</p>}
            <p className="mt-4 text-[11px] text-[var(--ol-mute)]">회원 후기 {a.basedOn}건과 업장 정보를 바탕으로 AI가 정리했어요. 실제와 다를 수 있어요.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function ReviewSheet({ open, onClose, shopId, onDone }: { open: boolean; onClose: () => void; shopId: string; onDone: () => void }) {
  const [s, setS] = useState({ scoreService: 0, scoreCondition: 0, scoreSatisfy: 0 });
  const [content, setContent] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function send() {
    setErr(''); setBusy(true);
    try { await api.post(`/shops/${shopId}/vip-review`, { ...s, content }); setContent(''); setS({ scoreService: 0, scoreCondition: 0, scoreSatisfy: 0 }); onDone(); }
    catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }
  return (
    <Sheet open={open} onClose={onClose} title="ViP 후기 쓰기">
      {([['scoreService', '서비스'], ['scoreCondition', '컨디션'], ['scoreSatisfy', '만족도']] as const).map(([k, l]) => (
        <div key={k} className="flex items-center justify-between py-2.5">
          <span className="text-[14.5px]">{l}</span>
          <span className="flex gap-1">
            {[1, 2, 3, 4, 5].map(i => (
              <button key={i} onClick={() => setS(p => ({ ...p, [k]: i }))} aria-label={`${l} ${i}점`} className={i <= s[k] ? 'text-[var(--ol-gold)]' : 'text-[#3a3940]'}><Ic.Star size={26} /></button>
            ))}
          </span>
        </div>
      ))}
      <textarea className="ol-input mt-3" rows={5} value={content} onChange={e => setContent(e.target.value)} maxLength={1000} placeholder="방문 경험을 10자 이상 남겨 주세요" />
      <p className="mt-1 text-right text-[12px] text-[var(--ol-mute)]">{content.length}/1000</p>
      {err && <p className="mt-2 text-[13px] text-[#ff8a7a]">{err}</p>}
      <button disabled={busy} onClick={send} className="mt-4 w-full h-[54px] ol-btn-gold text-[16px]">{busy ? '올리는 중…' : '후기 올리기'}</button>
    </Sheet>
  );
}
