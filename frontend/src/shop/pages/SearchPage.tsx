import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import { IconChevronLeft, IconClose, IconSearch } from '../icons';
import {
  CATEGORY_LIST, clearKeywords, EVENT_FILTERS, getKeywords, getRecent, hereQuery, pushKeyword, REGION_LIST, ShopCardData,
  SORTS, THERAPIST_FILTERS, useGender, useHere,
} from '../lib';
import { Chip, Empty, ShopImage, ShopListItem, Skeleton } from '../ui';

export default function SearchPage() {
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const { here } = useHere();
  const [gender] = useGender();
  const q = sp.get('q') ?? '';
  const region = sp.get('region') ?? '';
  const district = sp.get('district') ?? '';
  const sort = sp.get('sort') ?? (q || region ? 'recommend' : '');
  const event = sp.get('event') ?? '';
  const therapist = sp.get('therapist') ?? '';
  const category = sp.get('category') ?? '';
  const searching = !!(q || region || sp.get('sort') || event || category || therapist);

  const [text, setText] = useState(q);
  const [recent, setRecent] = useState<ShopCardData[]>([]);
  const [keywords, setKeywords] = useState(getKeywords());
  const [regionCounts, setRegionCounts] = useState<{ region: string; district: string; count: number }[]>([]);
  const [pickRegion, setPickRegion] = useState('');
  const [list, setList] = useState<ShopCardData[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const sentinel = useRef<HTMLDivElement>(null);
  const reqId = useRef(0);

  useEffect(() => { setText(q); }, [q]);

  useEffect(() => {
    const ids = getRecent().slice(0, 12);
    if (ids.length) api.get(`/shops?ids=${ids.join(',')}&limit=12&${hereQuery(here)}`).then(r => {
      const by = new Map((r.data.shops as ShopCardData[]).map(s => [s.id, s]));
      setRecent(ids.map(id => by.get(id)).filter(Boolean) as ShopCardData[]);
    }).catch(() => {});
    api.get('/shops/regions').then(r => setRegionCounts(r.data)).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function params(p: number) {
    const x = new URLSearchParams(hereQuery(here, gender));
    if (q) x.set('q', q);
    if (region) x.set('region', region);
    if (district) x.set('district', district);
    if (event) x.set('event', event);
    if (therapist) x.set('therapist', therapist);
    if (category) x.set('category', category);
    x.set('sort', sort || 'recommend');
    x.set('page', String(p));
    x.set('limit', '20');
    return x.toString();
  }

  useEffect(() => {
    if (!searching) { setList(null); return; }
    const id = ++reqId.current;
    setList(null); setPage(1);
    api.get(`/shops?${params(1)}`).then(r => { if (id === reqId.current) { setList(r.data.shops); setTotal(r.data.total); } }).catch(() => setList([]));
  }, [q, region, district, sort, event, therapist, category, gender, here.lat]); // eslint-disable-line react-hooks/exhaustive-deps

  // 끝까지 내리면 다음 쪽
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !list || list.length >= total) return;
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      const next = page + 1;
      const id = reqId.current;
      setPage(next);
      api.get(`/shops?${params(next)}`).then(r => { if (id === reqId.current) setList(l => [...(l ?? []), ...r.data.shops]); });
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [list, total, page]); // eslint-disable-line react-hooks/exhaustive-deps

  function set(k: string, v: string) {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    if (k === 'region') n.delete('district');
    setSp(n);
  }
  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const t = text.trim();
    if (!t) return;
    pushKeyword(t);
    setKeywords(getKeywords());
    const n = new URLSearchParams();
    n.set('q', t);
    setSp(n);
  }

  const districts = regionCounts.filter(r => r.region === (pickRegion || region)).sort((a, b) => b.count - a.count);

  return (
    <div className="bg-white min-h-full">
      <header className="sticky top-0 z-40 bg-white px-2 pt-2 pb-2.5 border-b border-[#F0F1F4]">
        <div className="flex items-center gap-1">
          <button onClick={() => (searching ? setSp(new URLSearchParams()) : nav(-1))} className="w-10 h-10 flex items-center justify-center" aria-label="뒤로"><IconChevronLeft size={24} /></button>
          <form onSubmit={submit} className="flex-1 flex items-center h-11 rounded-xl bg-[#F2F3F6] px-3">
            <input value={text} onChange={e => setText(e.target.value)} placeholder="지역명, 지하철역, 동이름, 샵명" className="flex-1 bg-transparent outline-none text-[16px] placeholder:text-[#9AA0A8]" enterKeyHint="search" />
            {text && <button type="button" onClick={() => setText('')} className="text-[#9AA0A8]" aria-label="지우기"><IconClose size={18} /></button>}
          </form>
          <button onClick={() => submit()} className="w-11 h-10 flex items-center justify-center" aria-label="검색"><IconSearch size={24} /></button>
        </div>
      </header>

      {!searching ? (
        <div>
          {!!recent.length && (
            <section className="pt-5">
              <div className="flex justify-between items-center px-4 mb-3"><h2 className="text-[16px] font-bold">최근 본 샵</h2><Link to="/my/recent" className="text-[13px] text-[#8B8F98]">더보기</Link></div>
              <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
                {recent.map(s => (
                  <Link key={s.id} to={`/shops/${s.id}`} className="w-[100px] flex-shrink-0">
                    <ShopImage src={s.image} alt={s.name} className="w-[100px] h-[70px] rounded-xl" />
                    <p className="mt-1.5 text-[12.5px] text-[#333] truncate">{s.area.replace(/동$/, '')} {s.name}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <div className="h-2.5 bg-[var(--pa-bg)] mt-5" />
          <section className="pt-5 px-4">
            <h2 className="text-[16px] font-bold mb-3">지역 검색</h2>
            <div className="grid grid-cols-6 gap-2">
              {REGION_LIST.map(r => {
                const n = regionCounts.filter(x => x.region === r).reduce((a, x) => a + x.count, 0);
                return (
                  <button key={r} onClick={() => setPickRegion(p => (p === r ? '' : r))}
                    className={`h-9 rounded-full text-[14px] ${pickRegion === r ? 'bg-[var(--pa-blue)] text-white font-semibold' : 'bg-[#EEF4FF] text-[var(--pa-blue)]'} ${n ? '' : 'opacity-50'}`}>{r}</button>
                );
              })}
            </div>
            {pickRegion && (
              <div className="mt-3 rounded-2xl bg-[#F6F7F9] p-3 grid grid-cols-3 gap-2">
                <button onClick={() => setSp(new URLSearchParams({ region: pickRegion }))} className="h-10 rounded-lg bg-white text-[14px] font-semibold">{pickRegion} 전체</button>
                {districts.map(d => (
                  <button key={d.district} onClick={() => setSp(new URLSearchParams({ region: pickRegion, district: d.district }))} className="h-10 rounded-lg bg-white text-[14px]">
                    {d.district} <span className="text-[#8B8F98] text-[12px]">{d.count}</span>
                  </button>
                ))}
                {!districts.length && <p className="col-span-3 py-3 text-center text-[13px] text-[#8B8F98]">아직 등록된 샵이 없어요</p>}
              </div>
            )}
          </section>
          <div className="h-2.5 bg-[var(--pa-bg)] mt-5" />
          <section className="pt-5 px-4">
            <h2 className="text-[16px] font-bold mb-3">관리 종류</h2>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_LIST.map(c => <button key={c} onClick={() => setSp(new URLSearchParams({ category: c }))} className="h-9 px-3.5 rounded-full border border-[#E3E5E9] text-[14px]">{c}</button>)}
            </div>
          </section>
          <div className="h-2.5 bg-[var(--pa-bg)] mt-5" />
          <section className="pt-5 px-4 pb-10">
            <div className="flex justify-between items-center mb-3"><h2 className="text-[16px] font-bold">최근검색어</h2>
              {!!keywords.length && <button onClick={() => { clearKeywords(); setKeywords([]); }} className="text-[13px] text-[#8B8F98]">전체삭제</button>}
            </div>
            <div className="flex flex-wrap gap-2">
              {keywords.map(k => <button key={k} onClick={() => setSp(new URLSearchParams({ q: k }))} className="h-9 px-3.5 rounded-full bg-[#F2F3F6] text-[14px] text-[#333]">{k}</button>)}
              {!keywords.length && <p className="text-[13.5px] text-[#9AA0A8]">최근 검색한 말이 없어요</p>}
            </div>
          </section>
        </div>
      ) : (
        <div>
          <div className="px-4 pt-3 flex items-center justify-between">
            <p className="text-[15px] text-[#333]">
              <b>{q ? `'${q}'` : [region, district].filter(Boolean).join(' ') || category || event || '전체'}</b> 검색결과 <b className="text-[var(--pa-red)]">{list ? total : ''}</b>
            </p>
            <select value={sort || 'recommend'} onChange={e => set('sort', e.target.value)} className="text-[14px] bg-transparent text-[#333]">
              {[...SORTS, { value: 'confirm', label: '확정률순' }].map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 py-3">
            <Chip active={!therapist} onClick={() => set('therapist', '')}>전체</Chip>
            {THERAPIST_FILTERS.map(t => <Chip key={t} active={therapist === t} onClick={() => set('therapist', therapist === t ? '' : t)}>{t}</Chip>)}
            <span className="w-px bg-[#E3E5E9] mx-1 flex-shrink-0" />
            {EVENT_FILTERS.map(e => <Chip key={e} active={event === e} onClick={() => set('event', event === e ? '' : e)}>{e}</Chip>)}
          </div>
          <div className="px-4">
            {list === null ? [0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[92px] my-3" />)
              : list.length ? list.map(s => <ShopListItem key={s.id} s={s} />)
                : <Empty icon={<IconSearch size={28} />} title="찾는 샵이 없어요" desc={'동네 이름이나 지하철역으로\n다시 검색해 보세요'} />}
            <div ref={sentinel} className="h-10" />
          </div>
        </div>
      )}
    </div>
  );
}
