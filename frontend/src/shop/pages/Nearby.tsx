import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import ShopMap, { MapPin } from '../ShopMap';
import { IconBolt, IconCalendarCheck, IconChevronLeft, IconList, IconLocate, IconMap, IconSearch, IconSliders } from '../icons';
import { hereQuery, ShopCardData, SORTS, THERAPIST_FILTERS, useGender, useHere } from '../lib';
import { Chip, Empty, ShopListItem } from '../ui';

type Bounds = { s: number; w: number; n: number; e: number; lat: number; lng: number };

export default function Nearby() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const { here, locate } = useHere();
  const [gender] = useGender();
  const [shops, setShops] = useState<ShopCardData[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [selected, setSelected] = useState<string | null>(sp.get('focus'));
  const [therapist, setTherapist] = useState('');
  const [sort, setSort] = useState('recommend');
  const [onlyApp, setOnlyApp] = useState(false);
  const [onlyConfirm, setOnlyConfirm] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const [center, setCenter] = useState({ lat: here.lat, lng: here.lng });
  const [area, setArea] = useState('');
  const listMode = sp.get('view') === 'list';
  const timer = useRef<number>();
  const reqId = useRef(0);

  // 상세에서 '주변샵 보기'로 왔으면 그 샵 위치로
  useEffect(() => {
    const f = sp.get('focus');
    if (!f) return;
    api.get(`/shops/${f}`).then(r => { setCenter({ lat: r.data.lat, lng: r.data.lng }); setRecenter(x => x + 1); }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sp.get('focus')) { setCenter({ lat: here.lat, lng: here.lng }); setRecenter(x => x + 1); }
  }, [here.lat, here.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!bounds) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const id = ++reqId.current;
      const q = new URLSearchParams(hereQuery(here, gender));
      q.set('bounds', [bounds.s, bounds.w, bounds.n, bounds.e].join(','));
      q.set('sort', sort);
      q.set('limit', '300');
      if (therapist) q.set('therapist', therapist);
      if (onlyApp) q.set('app', '1');
      setLoading(true);
      api.get(`/shops?${q}`).then(r => {
        if (id !== reqId.current) return;
        let list: ShopCardData[] = r.data.shops;
        if (onlyConfirm) list = list.filter(s => (s.confirmRate ?? 0) >= 80);
        setShops(list);
        setTotal(onlyConfirm ? list.length : r.data.total);
        const near = [...list].sort((a, b) => Math.hypot(a.lat - bounds.lat, a.lng - bounds.lng) - Math.hypot(b.lat - bounds.lat, b.lng - bounds.lng))[0];
        setArea(near ? `${near.district} ${near.area}` : '이 지역');
      }).catch(() => {}).finally(() => { if (id === reqId.current) setLoading(false); });
    }, 250);
  }, [bounds, therapist, sort, onlyApp, onlyConfirm, gender]); // eslint-disable-line react-hooks/exhaustive-deps

  const pins: MapPin[] = useMemo(() => shops.map(s => ({ id: s.id, lat: s.lat, lng: s.lng, name: s.name, price: s.salePrice, therapist: s.therapist })), [shops]);
  const sel = shops.find(s => s.id === selected);

  function setList(on: boolean) {
    const n = new URLSearchParams(sp);
    if (on) n.set('view', 'list'); else n.delete('view');
    setSp(n, { replace: true });
  }

  const filters = (
    <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-2.5">
      <Chip onClick={() => setSortOpen(true)} className="!px-2.5"><IconSliders size={18} /></Chip>
      <Chip active={!therapist} onClick={() => setTherapist('')}>전체</Chip>
      {THERAPIST_FILTERS.map(t => <Chip key={t} active={therapist === t} onClick={() => setTherapist(t)}>{t}</Chip>)}
    </div>
  );
  const subFilters = (
    <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-2.5">
      <button onClick={() => setSortOpen(true)} className="flex-shrink-0 h-9 px-3.5 rounded-full border border-[var(--pa-red)] text-[var(--pa-red)] text-[14px] font-semibold">{SORTS.find(s => s.value === sort)?.label} ⌄</button>
      <Chip active={onlyApp} onClick={() => setOnlyApp(v => !v)}><span className="flex items-center gap-1"><IconBolt size={16} />실시간예약</span></Chip>
      <Chip active={onlyConfirm} onClick={() => setOnlyConfirm(v => !v)}><span className="flex items-center gap-1"><IconCalendarCheck size={16} />예약우수</span></Chip>
    </div>
  );

  return (
    <div className="relative h-[calc(100dvh-64px-env(safe-area-inset-bottom))] overflow-hidden">
      {/* 머리 */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center gap-2 px-3 pt-3">
        <button onClick={() => nav(-1)} className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center" aria-label="뒤로"><IconChevronLeft size={22} /></button>
        <Link to="/search" className="flex-1 h-11 rounded-full bg-white shadow flex items-center justify-center text-[15.5px] font-semibold text-[#222]">{area || '내 주변'}</Link>
        <Link to="/search" className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center" aria-label="검색"><IconSearch size={21} /></Link>
      </div>

      <ShopMap
        center={center}
        zoom={14}
        pins={pins}
        selectedId={selected}
        me={here.real ? here : null}
        onSelect={setSelected}
        onBounds={setBounds}
        recenterKey={recenter}
        className="absolute inset-0 z-0"
      />

      {/* 지도 위 버튼 */}
      {!listMode && (
        <>
          <button onClick={() => { locate(); setCenter({ lat: here.lat, lng: here.lng }); setRecenter(x => x + 1); }}
            className="absolute right-3 z-20 w-11 h-11 rounded-full bg-white shadow flex items-center justify-center" style={{ bottom: sel ? 290 : 168 }} aria-label="내 위치"><IconLocate size={22} /></button>
          <button onClick={() => setList(true)}
            className="absolute left-1/2 -translate-x-1/2 z-20 h-10 px-4 rounded-full bg-white shadow flex items-center gap-1.5 text-[14px] font-semibold" style={{ bottom: sel ? 290 : 168 }}>
            <IconList size={18} />목록보기 {total > 0 && <span className="text-[var(--pa-red)]">{total}</span>}
          </button>
        </>
      )}

      {/* 아래 시트 */}
      <div className={`absolute inset-x-0 bottom-0 z-30 bg-white rounded-t-[20px] shadow-[0_-6px_20px_rgba(0,0,0,.08)] transition-all duration-300 ${listMode ? 'top-[64px]' : ''}`}>
        <button onClick={() => setList(!listMode)} className="w-full pt-2.5 pb-1 flex justify-center" aria-label="목록 펼치기"><span className="w-10 h-1.5 rounded-full bg-[#D9DCE1]" /></button>
        {!listMode && sel && (
          <div className="px-4 pt-1"><ShopListItem s={sel} /></div>
        )}
        {filters}
        {subFilters}
        {listMode && (
          <div className="overflow-y-auto px-4 pb-24" style={{ height: 'calc(100% - 140px)' }}>
            <p className="text-[13px] text-[#8B8F98] py-1">{loading ? '불러오는 중…' : `지도 범위 안 ${total}곳`}</p>
            {shops.map(s => <ShopListItem key={s.id} s={s} />)}
            {!loading && !shops.length && <Empty title="이 근처엔 샵이 없어요" desc="지도를 옮기거나 필터를 바꿔 보세요" />}
          </div>
        )}
      </div>

      {listMode && (
        <button onClick={() => setList(false)} className="absolute left-1/2 -translate-x-1/2 bottom-5 z-40 h-11 px-5 rounded-full bg-[#2B2F36] text-white shadow-lg flex items-center gap-1.5 text-[14.5px] font-semibold">
          <IconMap size={18} />지도보기
        </button>
      )}

      {sortOpen && (
        <div className="fixed inset-0 z-[80] bg-black/40 flex items-end justify-center" onClick={() => setSortOpen(false)}>
          <div className="w-full max-w-[480px] bg-white rounded-t-[20px] p-5 pb-[calc(20px+env(safe-area-inset-bottom))]" onClick={e => e.stopPropagation()}>
            <p className="text-[17px] font-bold mb-3">정렬</p>
            {SORTS.map(s => (
              <button key={s.value} onClick={() => { setSort(s.value); setSortOpen(false); }}
                className={`w-full text-left py-3 text-[15.5px] ${sort === s.value ? 'text-[var(--pa-red)] font-bold' : 'text-[#333]'}`}>{s.label}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
