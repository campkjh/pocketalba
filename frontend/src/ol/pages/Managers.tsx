// 문의하기 = 부장 광고 페이지: 부장 리스트 / 추천 부장 / 실시간(상담 가능) → 상세 → 연락처 공개
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import * as Ic from '../icons';
import { Empty, errMsg, IMG, Img, OlHeader, Sheet } from '../ui';

export interface Manager {
  id: string; name: string; photoUrl: string | null; headline: string; intro: string; areas: string[];
  status: 'AVAILABLE' | 'BUSY' | 'OFF'; shops: { id: string; name: string; area: string }[];
  isRecommended: boolean; isLive: boolean; inquiryCount: number; viewCount: number;
}

export function StatusDot({ s }: { s: Manager['status'] }) {
  if (s === 'AVAILABLE') return <span className="flex items-center gap-1 text-[12px] text-[var(--ol-green)]"><span className="w-[7px] h-[7px] rounded-full bg-[var(--ol-green)]" />상담 가능</span>;
  if (s === 'BUSY') return <span className="flex items-center gap-1 text-[12px] text-[#c9b48a]"><span className="w-[7px] h-[7px] rounded-full bg-[#c9b48a]" />자리 확인중</span>;
  return <span className="flex items-center gap-1 text-[12px] text-[var(--ol-mute)]"><span className="w-[7px] h-[7px] rounded-full bg-[var(--ol-mute)]" />상담 종료</span>;
}

// 문의하기 = 바로 전화(261212 사장): 문의 수 올리고 번호 받아 tel: 로. 실패하면 안내.
export async function callManager(id: string) {
  try {
    const r = await api.post(`/managers/${id}/inquiry`);
    if (r.data?.phone) window.location.href = `tel:${r.data.phone}`;
  } catch (e) { alert(errMsg(e, '연락처를 불러오지 못했어요')); }
}

export function ContactSheet({ m, onClose }: { m: Manager | null; onClose: () => void }) {
  const [c, setC] = useState<{ phone: string; kakaoId: string | null } | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    setC(null); setErr('');
    if (m) api.post(`/managers/${m.id}/inquiry`).then(r => setC(r.data)).catch(e => setErr(errMsg(e)));
  }, [m]);
  const tel = c?.phone ?? '';
  const pretty = tel.length === 11 ? `${tel.slice(0, 3)}-${tel.slice(3, 7)}-${tel.slice(7)}` : tel;
  return (
    <Sheet open={!!m} onClose={onClose} title={m ? `${m.name}에게 문의` : ''}>
      {m && (
        <div>
          <div className="flex items-center gap-3">
            <Img src={m.photoUrl} alt={m.name} className="w-[56px] h-[56px] rounded-full" />
            <div>
              <p className="flex items-center gap-1 text-[16px] font-semibold">{m.name}<Ic.CrownFill size={15} className="text-[var(--ol-gold)]" /></p>
              <StatusDot s={m.status} />
            </div>
          </div>
          <p className="mt-4 text-[13px] leading-relaxed text-[var(--ol-sub)]">"밤의천하 보고 연락드렸어요"라고 말씀하시면 멤버 혜택으로 안내해 드립니다.</p>
          {err ? <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p> : !c ? (
            <div className="mt-5 h-[110px] rounded-[4px] bg-[#17171b] animate-pulse" />
          ) : (
            <div className="mt-5 space-y-2.5">
              <a href={`tel:${tel}`} className="h-[56px] w-full ol-btn-gold text-[16px] flex items-center justify-center gap-2"><Ic.Phone size={20} />전화하기 <span className="font-semibold opacity-80">{pretty}</span></a>
              <a href={`sms:${tel}`} className="h-[52px] w-full ol-btn-line text-[15px] flex items-center justify-center gap-2"><Ic.ChatPlain size={19} />문자 보내기</a>
              {c.kakaoId && (
                <button onClick={() => navigator.clipboard?.writeText(c.kakaoId!).catch(() => {})} className="h-[52px] w-full rounded-[4px] bg-[#FEE500] text-[#191600] font-bold text-[15px] flex items-center justify-center gap-2">
                  <Ic.Kakao size={19} />카카오톡 ID {c.kakaoId} <span className="text-[12px] font-semibold opacity-70">복사</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

export function ManagerCard({ m, onAsk }: { m: Manager; onAsk: () => void }) {
  return (
    <article className="py-4 flex gap-3.5 ol-fade-in">
      <Link to={`/managers/${m.id}`} className="relative flex-shrink-0">
        <Img src={m.photoUrl} alt={m.name} className="w-[92px] h-[112px] rounded-[4px]" />
        {m.isRecommended && <span className="absolute left-1.5 top-1.5 h-[18px] px-1.5 rounded bg-black/70 text-[10px] font-bold tracking-wider text-[var(--ol-gold)] flex items-center">추천</span>}
      </Link>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/managers/${m.id}`} className="min-w-0">
            <p className="flex items-center gap-1 text-[16.5px] font-semibold">{m.name}<Ic.CrownFill size={15} className="text-[var(--ol-gold)]" /></p>
            <p className="mt-0.5 text-[12.5px] text-[var(--ol-sub)] truncate">{[...m.shops.map(s => s.name), ...m.areas].slice(0, 3).join(' · ')}</p>
          </Link>
          <StatusDot s={m.status} />
        </div>
        <p className="mt-1.5 text-[13px] leading-snug text-[#cfc9be] line-clamp-2">{m.headline || m.intro}</p>
        <div className="mt-auto pt-2.5 flex items-center justify-between">
          <span className="text-[11.5px] text-[var(--ol-mute)]">문의 {m.inquiryCount.toLocaleString()}</span>
          <button onClick={onAsk} className="h-[36px] px-4 ol-btn-gold text-[13.5px] flex items-center gap-1"><Ic.Phone size={15} />전화 문의</button>
        </div>
      </div>
    </article>
  );
}

export default function Managers() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') as 'all' | 'recommend' | 'live') || 'all';
  const shopId = sp.get('shopId') ?? '';
  const [data, setData] = useState<{ fallback: boolean; managers: Manager[] } | null>(null);
  const [shopName, setShopName] = useState('');
  const [ask, setAsk] = useState<Manager | null>(null);

  useEffect(() => {
    setData(null);
    const q = new URLSearchParams({ tab });
    if (shopId) q.set('shopId', shopId);
    api.get(`/managers?${q}`).then(r => setData(r.data)).catch(() => setData({ fallback: false, managers: [] }));
  }, [tab, shopId]);
  useEffect(() => { if (shopId) api.get(`/shops/${shopId}`).then(r => setShopName(r.data.name)).catch(() => {}); }, [shopId]);

  const setTab = (t: string) => { const n = new URLSearchParams(sp); n.set('tab', t); setSp(n, { replace: true }); };

  return (
    <div>
      <OlHeader back title="문의하기" />
      <section className="relative mx-4 mt-4 h-[120px] rounded-[4px] overflow-hidden border border-[var(--ol-line)]">
        <img src={IMG('manager-1.jpg')} alt="" className="absolute right-0 top-0 h-full w-[55%] object-cover object-top opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0d0c0f] via-[#0d0c0f]/90 to-transparent" />
        <div className="relative p-5">
          <p className="ol-serif text-[11px] tracking-[.3em] text-[var(--ol-gold)]">BAMCHEONHA NETWORK</p>
          <p className="mt-1.5 ol-serif-kr text-[18px] font-semibold leading-snug">밤의천하 전담<br />부장 네트워크</p>
        </div>
      </section>
      {shopId && (
        <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-[4px] bg-[var(--ol-gold)]/8 border border-[var(--ol-line)] text-[13px] flex items-center gap-2">
          <Ic.Store size={16} className="text-[var(--ol-gold)]" />
          <span className="flex-1 truncate"><b className="text-[var(--ol-gold)]">{shopName || '선택한 업장'}</b> {data?.fallback ? '담당 부장이 없어 전체 부장을 보여드려요' : '담당 부장'}</span>
          <button onClick={() => { const n = new URLSearchParams(sp); n.delete('shopId'); setSp(n, { replace: true }); }} className="text-[var(--ol-mute)]" aria-label="업장 거르기 해제"><Ic.Close size={16} /></button>
        </div>
      )}
      <div className="sticky top-[60px] z-30 mt-3 bg-[#09090b]/95 backdrop-blur-md border-b border-[var(--ol-line2)] flex">
        {([['all', '부장 리스트'], ['recommend', '추천 부장'], ['live', '실시간']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`relative flex-1 h-[48px] text-[14.5px] ${tab === k ? 'text-[var(--ol-gold)] font-semibold ol-tab-on' : 'text-[var(--ol-mute)]'}`}>
            {l}{k === 'live' && <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[var(--ol-green)] align-middle" />}
          </button>
        ))}
      </div>
      <div className="px-4 pt-2 pb-8 ol-list">
        {data == null ? [0, 1, 2].map(i => <div key={i} className="my-3 ol-card h-[140px] animate-pulse" />)
          : data.managers.length === 0 ? <Empty text={tab === 'live' ? '지금 상담 가능한 부장이 없어요' : '등록된 부장이 없어요'} sub="잠시 후 다시 확인해 주세요" />
          : data.managers.map(m => <ManagerCard key={m.id} m={m} onAsk={() => callManager(m.id)} />)}
      </div>
      <p className="px-5 pb-10 text-[11.5px] leading-relaxed text-[var(--ol-mute)]">부장 정보는 각 부장이 직접 등록한 광고입니다. 밤의천하는 예약·이용 과정의 분쟁에 대해 중개 책임을 지지 않습니다.</p>
      <ContactSheet m={ask} onClose={() => setAsk(null)} />
    </div>
  );
}

export function ManagerDetail() {
  const { id } = useParams();
  const [m, setM] = useState<Manager | null>(null);
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState<Manager | null>(null);
  useEffect(() => { api.get(`/managers/${id}`).then(r => setM(r.data)).catch(e => setErr(errMsg(e))); }, [id]);
  if (err) return <div><OlHeader back title="부장" /><Empty text={err} /></div>;
  if (!m) return <div><OlHeader back title="" /><div className="aspect-[4/5] bg-[#141417] animate-pulse" /></div>;
  return (
    <div className="pb-[calc(96px+env(safe-area-inset-bottom))]">
      <OlHeader back title={m.name} />
      <div className="relative">
        <Img src={m.photoUrl} alt={m.name} className="w-full aspect-[4/4] object-top" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#09090b] to-transparent" />
        <div className="absolute left-5 bottom-4">
          <StatusDot s={m.status} />
          <p className="mt-1 flex items-center gap-1.5 ol-serif-kr text-[26px] font-semibold">{m.name}<Ic.CrownFill size={20} className="text-[var(--ol-gold)]" /></p>
          <p className="text-[13px] text-[var(--ol-sub)]">{m.areas.join(' · ')}</p>
        </div>
      </div>
      <section className="px-5 pt-4">
        {m.headline && <p className="ol-serif-kr text-[17px] leading-snug text-[var(--ol-gold3)]">“{m.headline}”</p>}
        {m.intro && <p className="mt-3 text-[14.5px] leading-[1.75] text-[#d9d3c8] whitespace-pre-line">{m.intro}</p>}
        {m.shops.length > 0 && (
          <>
            <p className="mt-7 text-[13px] font-semibold text-[var(--ol-sub)]">담당 업장</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {m.shops.map(s => <Link key={s.id} to={`/partners/${s.id}`} className="h-[36px] px-3.5 rounded-[4px] border border-[var(--ol-line)] text-[13.5px] text-[var(--ol-gold)] flex items-center gap-1">{s.name}<Ic.Next size={13} /></Link>)}
            </div>
          </>
        )}
        <p className="mt-7 text-[12px] text-[var(--ol-mute)]">문의 {m.inquiryCount.toLocaleString()} · 조회 {m.viewCount.toLocaleString()}</p>
      </section>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-[#0b0b0d]/95 backdrop-blur-md border-t border-[var(--ol-line)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <button onClick={() => callManager(m.id)} className="h-[56px] w-full ol-btn-gold text-[16px] flex items-center justify-center gap-2"><Ic.Phone size={20} />{m.name}에게 전화 문의</button>
      </div>
      <ContactSheet m={ask} onClose={() => setAsk(null)} />
    </div>
  );
}
