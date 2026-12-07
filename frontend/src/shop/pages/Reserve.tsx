// 바로예약: ① 날짜·시간 → ② 코스·인원 → ③ 예약자 정보·동의 → 완료
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { IconCalendar, IconCheck, IconMinus, IconPlus, IconStore } from '../icons';
import { won } from '../lib';
import { PageHeader, Skeleton } from '../ui';

interface Slot { time: string; nextDay: boolean; date: string }
interface Day { date: string; slots: Slot[] }
interface Course { id: string; group: string; name: string; minutes: number; price: number; salePrice: number }
interface ShopLite { id: string; name: string; area: string; courses: Course[]; coupon: { pct: number; used: boolean } | null; appDiscountPct: number; phone: string }

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const dayOf = (d: string) => new Date(`${d}T12:00:00+09:00`);
const md = (d: string) => `${dayOf(d).getMonth() + 1}/${dayOf(d).getDate()}(${WD[dayOf(d).getDay()]})`;
const longDate = (d: string, t: string) => `${dayOf(d).getFullYear()}년 ${dayOf(d).getMonth() + 1}월 ${dayOf(d).getDate()}일 ${t}`;

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl border border-[#EEF0F3] p-4 ${className}`}>{children}</div>;
}

export default function Reserve() {
  const { shopId } = useParams<{ shopId: string }>();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const step = sp.get('step') ?? '1';

  const [shop, setShop] = useState<ShopLite | null>(null);
  const [days, setDays] = useState<Day[] | null>(null);
  const [err, setErr] = useState('');
  const [date, setDate] = useState(sp.get('d') ?? '');
  const [slot, setSlot] = useState<Slot | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [phone, setPhone] = useState('010');
  const [request, setRequest] = useState('');
  const [agree, setAgree] = useState({ a: false, b: false, c: false });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<any>(null);

  useEffect(() => {
    if (!shopId) return;
    api.get(`/shops/${shopId}`).then(r => setShop(r.data)).catch(e => setErr(e?.response?.data?.error || '샵을 찾을 수 없어요'));
    api.get(`/shops/${shopId}/slots`).then(r => {
      setDays(r.data.days);
      if (r.data.days[0] && !date) setDate(r.data.days[0].date);
    }).catch(() => setDays([]));
  }, [shopId]); // eslint-disable-line react-hooks/exhaustive-deps

  // 새로고침 등으로 앞 단계 값이 없으면 1단계로
  useEffect(() => {
    if (step !== '1' && !slot && !done) setSp({ step: '1' }, { replace: true });
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  const day = days?.find(d => d.date === date);
  const items = useMemo(() => (shop?.courses ?? []).filter(c => counts[c.id] > 0).map(c => ({ ...c, count: counts[c.id] })), [shop, counts]);
  const total = items.reduce((a, i) => a + i.salePrice * i.count, 0);
  const people = items.reduce((a, i) => a + i.count, 0);
  const couponPct = user && shop?.coupon && !shop.coupon.used ? shop.coupon.pct : 0;
  const discount = Math.floor((total * couponPct) / 100 / 100) * 100;
  const phoneOk = /^01[016789]\d{7,8}$/.test(phone.replace(/\D/g, ''));
  const allAgree = agree.a && agree.b && agree.c;

  function go(s: string) { setSp({ step: s }); window.scrollTo(0, 0); }

  async function submit() {
    if (!shop || !slot || !phoneOk || !allAgree || busy) return;
    setBusy(true); setErr('');
    try {
      const r = await api.post('/reservations', {
        shopId: shop.id, date, time: slot.time, phone: phone.replace(/\D/g, ''), request,
        items: items.map(i => ({ courseId: i.id, count: i.count })),
      });
      setDone(r.data);
      setSp({ step: 'done' }, { replace: true });
    } catch (e: any) {
      setErr(e?.response?.data?.error || '예약 신청에 실패했어요. 잠시 후 다시 해 주세요');
    } finally { setBusy(false); }
  }

  if (err && !shop) return <div><PageHeader title="바로예약" /><p className="p-10 text-center text-[#555]">{err}</p></div>;
  if (!shop || !days) return <div><PageHeader title="바로예약" /><div className="p-4 space-y-3"><Skeleton className="h-28" /><Skeleton className="h-72" /></div></div>;

  // ── 완료 ──
  if (step === 'done' && done) {
    return (
      <div className="min-h-screen bg-[var(--pa-bg)]">
        <PageHeader title="예약 신청 완료" onBack={() => nav(`/shops/${shop.id}`, { replace: true })} />
        <div className="p-4 space-y-3">
          <Card className="text-center py-8">
            <div className="mx-auto w-14 h-14 rounded-full bg-[var(--pa-red)] text-white flex items-center justify-center"><IconCheck size={30} /></div>
            <p className="mt-4 text-[20px] font-bold">예약을 신청했어요</p>
            <p className="mt-1.5 text-[14.5px] text-[#6B7280] leading-relaxed">{user ? '샵에서 확정하면 알림으로 알려 드려요.' : '확정 여부는 예약번호로 조회할 수 있어요.'}<br />급하면 샵에 바로 전화해 보세요.</p>
            <div className="mt-5 inline-flex flex-col items-center px-6 py-3 rounded-xl bg-[#F6F7F9]">
              <span className="text-[12.5px] text-[#8B8F98]">예약번호</span>
              <b className="text-[24px] tracking-[0.2em]">{done.code}</b>
            </div>
            {!user && <p className="mt-2 text-[12.5px] text-[#8B8F98]">비회원은 휴대폰 번호 + 예약번호로 조회·취소할 수 있어요</p>}
          </Card>
          <Card>
            <Row k="마사지샵" v={shop.name} />
            <Row k="예약일자" v={longDate(slot?.date ?? done.date, done.time)} />
            <Row k="선택코스" v={done.items.map((i: any) => `${i.name}(${i.count}명)`).join(', ')} />
            <Row k="결제 예정 금액" v={<b className="text-[var(--pa-red)]">{won(done.finalPrice)}</b>} />
            <p className="mt-2 text-[12.5px] text-[#8B8F98]">요금은 방문해서 샵에 바로 내요 (현장결제)</p>
          </Card>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <a href={`tel:${shop.phone}`} className="h-12 rounded-xl bg-white border border-[#E3E5E9] flex items-center justify-center text-[15px]">샵에 전화하기</a>
            <Link to={user ? '/my/reservations' : '/reservations/lookup'} replace className="h-12 rounded-xl bg-[var(--pa-red)] text-white flex items-center justify-center text-[15px] font-semibold">예약내역 보기</Link>
          </div>
        </div>
      </div>
    );
  }

  // ── ① 날짜·시간 ──
  if (step === '1') {
    const today = days[0]?.date;
    return (
      <div className="min-h-screen bg-[var(--pa-bg)] pb-36">
        <PageHeader title="바로예약" />
        <div className="p-4 space-y-3">
          {!days.length ? (
            <Card><p className="py-8 text-center text-[15px] text-[#555]">지금은 예약 가능한 시간이 없어요.<br />샵에 전화로 문의해 주세요.</p></Card>
          ) : (
            <>
              <Card>
                <p className="text-[16px] font-bold">{dayOf(date || today).getMonth() + 1}월</p>
                <div className="mt-3 flex gap-5">
                  {days.map((d, i) => (
                    <button key={d.date} onClick={() => { setDate(d.date); setSlot(null); }} className="flex flex-col items-center gap-2">
                      <span className="text-[13px] text-[#555]">{i === 0 ? '오늘' : WD[dayOf(d.date).getDay()]}</span>
                      <span className={`w-10 h-10 rounded-full flex items-center justify-center text-[15px] font-semibold ${date === d.date ? 'bg-[var(--pa-red)] text-white' : 'text-[#222]'}`}>{dayOf(d.date).getDate()}</span>
                    </button>
                  ))}
                </div>
              </Card>
              <Card>
                <p className="text-[16px] font-bold">시간선택</p>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {day?.slots.map((s, i) => {
                    const firstNext = s.nextDay && !day.slots[i - 1]?.nextDay;
                    return (
                      <FragmentSlot key={s.date + s.time} divider={firstNext ? `다음날 새벽 ${md(s.date)}` : ''}>
                        <button onClick={() => setSlot(s)}
                          className={`h-11 rounded-full border text-[15px] ${slot?.time === s.time && slot.date === s.date ? 'bg-[var(--pa-red)] border-[var(--pa-red)] text-white font-semibold' : 'border-[#E3E5E9] text-[#222]'}`}>
                          {s.time}
                        </button>
                      </FragmentSlot>
                    );
                  })}
                </div>
              </Card>
            </>
          )}
        </div>
        <Footer summary={`${shop.area} ${shop.name} | ${slot ? `${md(slot.date)} ${slot.time}` : date ? md(date) : ''}`}
          left={<button onClick={() => nav(-1)} className="flex-1 h-12 rounded-xl bg-[#F1F2F4] text-[15px]">취소</button>}
          right={<button disabled={!slot} onClick={() => go('2')} className="flex-1 h-12 rounded-xl bg-[var(--pa-red)] text-white text-[15px] font-semibold disabled:bg-[#D9DCE1]">다음</button>} />
      </div>
    );
  }

  // ── ② 코스 ──
  if (step === '2') {
    return (
      <div className="min-h-screen bg-[var(--pa-bg)] pb-36">
        <PageHeader title="코스선택" />
        <div className="p-4 space-y-3">
          <Card>
            <p className="flex items-center gap-2 text-[14.5px]"><IconStore size={18} className="text-[#555]" /><span className="text-[#8B8F98]">마사지샵 :</span> {shop.name}</p>
            <p className="mt-2 flex items-center gap-2 text-[14.5px]"><IconCalendar size={18} className="text-[#555]" /><span className="text-[#8B8F98]">예약일자 :</span> {slot && longDate(slot.date, slot.time)}</p>
          </Card>
          <Card>
            <p className="text-[16px] font-bold mb-3">코스선택</p>
            <div className="space-y-2.5">
              {shop.courses.map(c => {
                const pct = c.price > c.salePrice ? Math.round((1 - c.salePrice / c.price) * 100) : 0;
                const n = counts[c.id] ?? 0;
                return (
                  <div key={c.id} className={`rounded-xl border px-3.5 py-3 flex items-center justify-between ${n ? 'border-[var(--pa-red)] bg-[#FFF8F8]' : 'border-[#E9EBEF]'}`}>
                    <div>
                      <p className="text-[14.5px] text-[#333]">{c.group ? `${c.group} ` : ''}{c.name}</p>
                      <p className="mt-0.5 text-[15px]"><b>{won(c.salePrice)}</b>{pct > 0 && <> <s className="text-[12.5px] text-[#B0B4BC]">{won(c.price)}</s> <span className="text-[13px] text-[var(--pa-red)]">{pct}%</span></>}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => setCounts(x => ({ ...x, [c.id]: Math.max(0, n - 1) }))} className="w-8 h-8 rounded-full border border-[#E3E5E9] flex items-center justify-center text-[var(--pa-red)]" aria-label="빼기"><IconMinus size={16} /></button>
                      <b className="w-4 text-center text-[16px]">{n}</b>
                      <button onClick={() => people < 10 && setCounts(x => ({ ...x, [c.id]: n + 1 }))} className="w-8 h-8 rounded-full border border-[#E3E5E9] flex items-center justify-center text-[var(--pa-red)]" aria-label="더하기"><IconPlus size={16} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[12.5px] text-[#8B8F98]">여러 명이면 코스마다 인원을 늘려 주세요 (최대 10명)</p>
          </Card>
        </div>
        <Footer
          left={<div className="flex-1 flex flex-col justify-center"><span className="text-[12.5px] text-[#8B8F98]">총 결제금액</span><b className="text-[18px]">{won(total)}</b></div>}
          right={<button disabled={!people} onClick={() => go('3')} className="flex-1 h-12 rounded-xl bg-[var(--pa-red)] text-white text-[15px] font-semibold disabled:bg-[#D9DCE1]">다음</button>} />
      </div>
    );
  }

  // ── ③ 예약자 정보 ──
  return (
    <div className="min-h-screen bg-[var(--pa-bg)] pb-28">
      <PageHeader title="예약하기" />
      <div className="p-4 space-y-3">
        <Card>
          <p className="text-[17px] font-bold">예약자 정보</p>
          <p className="mt-2 text-[13.5px] text-[#6B7280] leading-relaxed">{user ? <>예약 결과는 <b className="text-[var(--pa-red)] font-semibold">알림</b>으로 알려 드려요.</> : <>샵이 이 번호로 연락드려요. 확정 여부는 <b className="text-[var(--pa-red)] font-semibold">예약번호</b>로 조회해요.</>}<br />개인정보 보호를 위해 <b className="text-[var(--pa-red)] font-semibold">번호는 예약일 다음날 자동으로 지워져요.</b></p>
          <label className="mt-3 block rounded-xl border border-[#E3E5E9] px-3.5 pt-2 pb-2.5 focus-within:border-[var(--pa-red)]">
            <span className="text-[12px] text-[#8B8F98]">휴대폰번호(-제외) <b className="text-[var(--pa-red)] font-semibold">필수</b></span>
            <input value={phone} onChange={e => setPhone(e.target.value.replace(/[^\d]/g, '').slice(0, 11))} inputMode="numeric" autoComplete="tel" className="block w-full mt-0.5 text-[17px] font-semibold outline-none" />
          </label>
          {!phoneOk && phone.length > 3 && <p className="mt-1.5 text-[12.5px] text-[var(--pa-red)]">휴대폰 번호를 끝까지 넣어 주세요</p>}
          {!user && <p className="mt-2 text-right text-[13px] text-[#555]">회원이세요? <Link to="/login" state={{ from: `/reserve/${shop.id}` }} className="underline font-semibold">로그인 및 회원가입</Link></p>}
        </Card>
        <Card>
          <p className="text-[17px] font-bold">요청사항</p>
          <textarea value={request} onChange={e => setRequest(e.target.value.slice(0, 300))} rows={3} placeholder="샵에 바라는 점을 적어 주세요 (예: 압 세게, 남자 관리사 원해요)" className="mt-3 w-full rounded-xl bg-[#F6F7F9] p-3 text-[15px] outline-none resize-none" />
        </Card>
        <Card>
          <p className="text-[17px] font-bold mb-2">예약정보</p>
          <Row k="마사지샵" v={shop.name} />
          <Row k="예약일자" v={slot ? longDate(slot.date, slot.time) : ''} />
          <Row k="선택코스" v={items.map(i => `${i.group ? i.group + ' ' : ''}${i.name}(${i.count}명)`).join(', ')} />
        </Card>
        <Card>
          <p className="text-[17px] font-bold mb-2">할인 및 결제 정보</p>
          <Row k="총 코스 가격" v={<b>{won(total)}</b>} />
          {discount > 0 && <Row k={`쿠폰 할인 (${couponPct}%)`} v={<span className="text-[var(--pa-red)]">-{won(discount)}</span>} />}
          <div className="my-2 h-px bg-[#F0F1F4]" />
          <Row k={<b className="text-[#111]">결제 예정 금액</b>} v={<b className="text-[18px] text-[var(--pa-red)]">{won(total - discount)}</b>} />
          {!user && shop.appDiscountPct > 0 && <p className="mt-2 text-[13px] text-[var(--pa-red)]">로그인하고 쿠폰 받으면 {shop.appDiscountPct}% 할인돼요</p>}
          {user && !couponPct && shop.appDiscountPct > 0 && !shop.coupon && <p className="mt-2 text-[13px] text-[var(--pa-red)]">샵 화면에서 {shop.appDiscountPct}% 쿠폰을 먼저 받으면 할인돼요</p>}
          <div className="mt-3 rounded-xl bg-[#F6F7F9] px-3.5 py-3 text-[13.5px] text-[#555]">결제수단 · <b className="text-[#222]">현장결제</b> (방문해서 샵에 바로 내요)</div>
        </Card>
        <Card>
          <label className="flex items-center gap-2.5 py-1 text-[15px] font-bold">
            <input type="checkbox" checked={allAgree} onChange={e => setAgree({ a: e.target.checked, b: e.target.checked, c: e.target.checked })} className="w-5 h-5 accent-[var(--pa-red)]" />전체동의
          </label>
          <div className="my-2 h-px bg-[#F0F1F4]" />
          {([['a', '매장이용 및 취소/환불규정 동의 (필수)'], ['b', '개인정보 수집 및 이용동의 (필수)'], ['c', '개인정보 제3자(샵) 제공동의 (필수)']] as const).map(([k, l]) => (
            <label key={k} className="flex items-center gap-2.5 py-1.5 text-[14px] text-[#444]">
              <input type="checkbox" checked={agree[k]} onChange={e => setAgree(x => ({ ...x, [k]: e.target.checked }))} className="w-[18px] h-[18px] accent-[var(--pa-red)]" />{l}
            </label>
          ))}
        </Card>
        <p className="px-1 text-[12px] text-[#9AA0A8] leading-relaxed">포켓알바는 통신판매중개자로서 예약 당사자가 아니며, 이용·환불 등에 대한 의무와 책임은 각 샵에 있습니다. 과음·퇴폐·불법 요구·무단 노쇼는 예약이 거절될 수 있어요.</p>
        {err && <p className="px-1 text-[14px] text-[var(--pa-red)]">{err}</p>}
      </div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-white border-t border-[#EEF0F3] px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))]">
        <button disabled={!phoneOk || !allAgree || busy} onClick={submit} className="w-full h-12 rounded-xl bg-[var(--pa-red)] text-white text-[16px] font-bold disabled:bg-[#D9DCE1]">
          {busy ? '신청 중…' : `${won(total - discount)} 예약 신청하기`}
        </button>
      </div>
    </div>
  );
}

function FragmentSlot({ divider, children }: { divider: string; children: React.ReactNode }) {
  return (
    <>
      {divider && (
        <div className="col-span-4 flex items-center gap-2 my-2 text-[12.5px] text-[#8B8F98]"><span className="flex-1 h-px bg-[#E3E5E9]" />{divider}<span className="flex-1 h-px bg-[#E3E5E9]" /></div>
      )}
      {children}
    </>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return <div className="flex justify-between gap-4 py-1.5 text-[14.5px]"><span className="text-[#6B7280] flex-shrink-0">{k}</span><span className="text-right text-[#222]">{v}</span></div>;
}

function Footer({ summary, left, right }: { summary?: string; left: React.ReactNode; right: React.ReactNode }) {
  return (
    <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-white border-t border-[#EEF0F3]">
      {summary && <p className="text-center text-[13.5px] text-[#555] py-2.5 border-b border-[#F0F1F4]">{summary}</p>}
      <div className="flex gap-2 px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))]">{left}{right}</div>
    </div>
  );
}
