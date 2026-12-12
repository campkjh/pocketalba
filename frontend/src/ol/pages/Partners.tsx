// 제휴업체: 목록(종류 칩·지도 보기) → 상세(사진·특징·이용 안내·지도·ViP 후기) → 문의하기(부장)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import ShopMap, { MapPin } from '../../shop/ShopMap';
import { hereQuery, useHere, type ShopCardData } from '../../shop/lib';
import { naverMapLink } from '../../shop/ShopMap';
import * as Ic from '../icons';
import { ago, BgVideo, Chip, Empty, errMsg, IMG, Img, OlHeader, SectionTitle, Sheet, Stars, VipBadge } from '../ui';

const NIGHT = ['룸', '텐카페', '하이퍼', '노래방', '바', '라운지'];
const CATS: { key: string; label: string; match: (t: string) => boolean }[] = [
  { key: '', label: '전체', match: () => true },
  { key: 'room', label: '룸·텐카', match: t => t === '룸' || t === '텐카페' },
  { key: 'hyper', label: '하이퍼', match: t => t === '하이퍼' },
  { key: 'karaoke', label: '노래방', match: t => t === '노래방' },
  { key: 'bar', label: '바·라운지', match: t => t === '바' || t === '라운지' },
  { key: 'wellness', label: '마사지', match: t => !NIGHT.includes(t) },
];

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

export function PartnerCard({ s, fav, onFav }: { s: ShopCardData; fav: boolean; onFav: () => void }) {
  return (
    <article className="ol-card ol-press-card overflow-hidden ol-fade-in p-2">
      <Link to={`/partners/${s.id}`} className="block relative aspect-[16/9] rounded-[20px] overflow-hidden">
        <Img src={s.image} alt={`${s.name} 내부`} className="w-full h-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        {s.isOpen && <span className="absolute left-3 top-3 h-[22px] px-2 rounded-full bg-black/55 backdrop-blur text-[11px] text-[var(--ol-green)] flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[var(--ol-green)]" />영업중</span>}
      </Link>
      <div className="px-3 pt-3 pb-2.5">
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
        </p>
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <Link to={`/partners/${s.id}#reviews`} className="h-[42px] ol-btn-line text-[13.5px] flex items-center justify-center gap-1.5"><Ic.StarLine size={16} />ViP 리뷰/평점</Link>
          <Link to={`/managers?shopId=${s.id}`} className="h-[42px] ol-btn-gold text-[13.5px] flex items-center justify-center gap-1.5"><Ic.ChatPlain size={16} />문의하기</Link>
        </div>
      </div>
    </article>
  );
}

export default function Partners() {
  const [sp, setSp] = useSearchParams();
  const cat = sp.get('cat') ?? '';
  const view = sp.get('view') === 'map' ? 'map' : 'list';
  const { here } = useHere();
  const [all, setAll] = useState<ShopCardData[] | null>(null);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'recommend' | 'rating' | 'distance'>('recommend');
  const [sel, setSel] = useState<string | null>(null);
  const { favs, toggle } = useFav();

  useEffect(() => {
    const p = new URLSearchParams(hereQuery(here, 'MALE'));
    p.set('limit', '300'); p.set('sort', sort);
    api.get(`/shops?${p}`).then(r => setAll(r.data.shops)).catch(() => setAll([]));
  }, [here.lat, here.lng, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const list = useMemo(() => {
    const c = CATS.find(x => x.key === cat) ?? CATS[0];
    const k = q.trim();
    let l = (all ?? []).filter(s => c.match(s.mainType));
    if (k) l = l.filter(s => `${s.name} ${s.area} ${s.district} ${s.mainType}`.includes(k));
    // 전체: 유흥 제휴업장 먼저
    if (!cat && sort === 'recommend') l = [...l].sort((a, b) => Number(NIGHT.includes(b.mainType)) - Number(NIGHT.includes(a.mainType)));
    return l;
  }, [all, cat, q, sort]);

  const pins: MapPin[] = list.map(s => ({ id: s.id, lat: s.lat, lng: s.lng, name: s.name }));
  const selShop = list.find(s => s.id === sel);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }); };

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
            <p className="mt-1 text-[13px] text-[var(--ol-sub)]">원라인이 엄선한 프리미엄 업장</p>
          </div>
        </section>
      )}
      <div className="sticky top-[60px] z-30 bg-[#09090b]/95 backdrop-blur-md pt-3 pb-3">
        <div className="px-4 flex gap-2">
          <label className="flex-1 h-[44px] rounded-[14px] bg-[#131316] border border-[var(--ol-line2)] flex items-center gap-2 px-3.5">
            <Ic.Search size={18} className="text-[var(--ol-mute)]" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="업장명 · 지역 검색" className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-[#5d5952]" />
          </label>
          <button onClick={() => set('view', view === 'map' ? '' : 'map')} className="h-[44px] px-3.5 rounded-[14px] border border-[var(--ol-line)] text-[var(--ol-gold)] flex items-center gap-1.5 text-[13.5px] font-semibold">
            {view === 'map' ? <><Ic.List size={18} />목록</> : <><Ic.MapIcon size={18} />지도</>}
          </button>
        </div>
        <div className="mt-3 px-4 flex gap-2 ol-scroll-x">
          {CATS.map(c => <Chip key={c.key} on={cat === c.key} onClick={() => set('cat', c.key)}>{c.label}</Chip>)}
        </div>
      </div>

      {view === 'map' ? (
        <div className="relative">
          <div className="ol-map-dark h-[calc(100vh-60px-118px-74px)] min-h-[420px]">
            <ShopMap center={{ lat: here.lat, lng: here.lng }} zoom={13} pins={pins} selectedId={sel} me={here.real ? here : null} onSelect={setSel} className="w-full h-full" />
          </div>
          {selShop && (
            <div className="absolute left-3 right-3 bottom-3 z-[500]">
              <Link to={`/partners/${selShop.id}`} className="ol-card-gold flex gap-3 p-3 bg-[#111114]">
                <Img src={selShop.image} alt={selShop.name} className="w-[86px] h-[86px] rounded-[12px] flex-shrink-0" />
                <div className="min-w-0 flex-1 py-0.5">
                  <p className="flex items-center gap-1.5"><b className="text-[16px] font-semibold truncate">{selShop.name}</b>{selShop.isPremium && <VipBadge />}</p>
                  <p className="mt-1 text-[12.5px] text-[var(--ol-sub)]">{selShop.mainType} · {selShop.district} {selShop.area}</p>
                  <p className="mt-1.5 flex items-center gap-1 text-[12.5px]"><Ic.Star size={12} className="text-[var(--ol-gold)]" />{selShop.rating ? five(selShop.rating).toFixed(1) : '신규'}</p>
                </div>
                <Ic.Next size={18} className="self-center text-[var(--ol-gold)]" />
              </Link>
            </div>
          )}
          <p className="absolute left-3 top-3 z-[500] h-[30px] px-3 rounded-[14px] bg-black/70 text-[12.5px] text-[var(--ol-gold)] flex items-center border border-[var(--ol-line)]">업장 {list.length}곳</p>
        </div>
      ) : (
        <div className="px-4 pb-8">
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
            <div className="mt-3 space-y-4">
              {list.map(s => <PartnerCard key={s.id} s={s} fav={favs.has(s.id)} onFav={() => toggle(s.id)} />)}
            </div>
          )}
        </div>
      )}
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
          {imgs.map((src, i) => <Img key={i} src={src} alt={`${d.name} 사진 ${i + 1}`} className="w-full flex-shrink-0 aspect-[4/3] snap-center" />)}
        </div>
        <span className="absolute right-3 bottom-3 h-[24px] px-2.5 rounded-full bg-black/60 text-[12px] flex items-center">{idx + 1} / {imgs.length}</span>
      </div>

      <section className="px-5 pt-5">
        <div className="flex items-center gap-2"><h1 className="ol-serif-kr text-[24px] font-semibold">{d.name}</h1>{d.isPremium && <VipBadge />}</div>
        <p className="mt-1.5 text-[13.5px] text-[var(--ol-sub)]">{d.mainType} · {d.district} {d.area}</p>
        <p className="mt-2 flex items-center gap-2 text-[14px]"><Stars value={r5} size={15} /><b>{r5 ? r5.toFixed(1) : '신규'}</b><span className="text-[var(--ol-mute)]">후기 {d.reviewCount}</span></p>
        {d.intro && <p className="mt-4 text-[14.5px] leading-[1.7] text-[#d9d3c8] whitespace-pre-line">{d.intro}</p>}
      </section>

      {features.length > 0 && (
        <section className="px-5 pt-6">
          <div className="grid grid-cols-4 gap-2">
            {features.map(f => {
              const Icon = FEATURE_ICON[f] ?? Ic.Spark;
              return (
                <div key={f} className="flex flex-col items-center text-center">
                  <span className="w-[54px] h-[54px] ol-tile-r border border-[var(--ol-line)] bg-[#121215] flex items-center justify-center text-[var(--ol-gold)]"><Icon size={24} /></span>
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
        <dl className="mt-3 ol-card divide-y divide-[var(--ol-line2)]">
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
        <div className="mt-3 ol-map-dark h-[170px] rounded-[20px] overflow-hidden border border-[var(--ol-line2)]">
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
                <span className="flex-1 h-[5px] rounded-full bg-white/8 overflow-hidden bg-[#26252a]"><span className="block h-full rounded-full bg-gradient-to-r from-[#b48a4f] to-[#ecd3a1]" style={{ width: `${((v ?? r5) / 5) * 100}%` }} /></span>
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
        <Link to={`/managers?shopId=${d.id}`} className="h-[56px] w-full ol-btn-gold text-[16px] flex items-center justify-center gap-2">
          <Ic.ChatPlain size={20} />문의하기 <span className="text-[13px] font-semibold opacity-75">(부장 안내 및 예약)</span>
        </Link>
      </div>
      <ReviewSheet open={write} onClose={() => setWrite(false)} shopId={d.id} onDone={() => { setWrite(false); load(); }} />
    </div>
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
