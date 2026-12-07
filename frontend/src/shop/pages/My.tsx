// MY 탭과 하위 화면들
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import {
  IconBell, IconCalendarCheck, IconChevronRight, IconClock, IconCoupon, IconEditSquare, IconEye, IconHandshake,
  IconHeart, IconLogout, IconMegaphone, IconPencil, IconStar, IconStore, IconTrash, IconUser,
} from '../icons';
import { getRecent, hereQuery, ShopCardData, useHere, won } from '../lib';
import { Empty, PageHeader, ShopImage, ShopListItem, Skeleton } from '../ui';
import { stars10 } from './ShopDetail';

function MenuRow({ to, icon, label, sub, onClick }: { to?: string; icon: React.ReactNode; label: string; sub?: string; onClick?: () => void }) {
  const inner = (
    <>
      <span className="text-[#444]">{icon}</span>
      <span className="flex-1 text-[15.5px] text-[#222]">{label}{sub && <span className="ml-1 text-[13px] text-[#8B8F98]">{sub}</span>}</span>
      <IconChevronRight size={17} className="text-[#B0B4BC]" />
    </>
  );
  const cls = 'flex items-center gap-3 h-[54px] px-1 border-b border-[#F2F3F5] last:border-0';
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button onClick={onClick} className={`${cls} w-full text-left`}>{inner}</button>;
}

export function MyHome() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [counts, setCounts] = useState({ res: 0, fav: 0, coupon: 0 });
  useEffect(() => {
    if (!user) return;
    Promise.all([
      api.get('/reservations/my').then(r => r.data.filter((x: any) => ['REQUESTED', 'CONFIRMED'].includes(x.status)).length).catch(() => 0),
      api.get('/shops/my/favorites').then(r => r.data.length).catch(() => 0),
      api.get('/shops/my/coupons').then(r => r.data.filter((x: any) => !x.usedAt).length).catch(() => 0),
    ]).then(([res, fav, coupon]) => setCounts({ res, fav, coupon }));
  }, [user]);

  return (
    <div className="min-h-screen bg-[var(--pa-bg)]">
      <PageHeader title="마이페이지" />
      <div className="p-4 space-y-3">
        <div className="bg-white rounded-2xl p-5">
          {user ? (
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[12.5px] text-[#8B8F98]">{user.role === 'BUSINESS' ? '사장님 회원' : user.role === 'ADMIN' ? '관리자' : '일반 회원'}</p>
                <p className="text-[18px] font-bold truncate">{(user as any).nickname || user.email.split('@')[0]} 님</p>
              </div>
              <button onClick={() => { logout(); nav('/'); }} className="flex items-center gap-1 h-9 px-3 rounded-lg bg-[#F2F3F6] text-[13px] text-[#555]"><IconLogout size={16} />로그아웃</button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] text-[#8B8F98]">지금 가입하고 할인쿠폰으로 예약하세요!</p>
                <Link to="/login" className="mt-1 flex items-center gap-1.5 text-[18px] font-bold text-[var(--pa-red)]"><IconUser size={20} />로그인 및 회원가입하기 <IconChevronRight size={16} /></Link>
              </div>
              <Link to="/my/coupons" className="flex-shrink-0 h-9 px-3 rounded-lg border border-[var(--pa-red)] text-[var(--pa-red)] text-[13px] font-semibold flex items-center">MY 혜택</Link>
            </div>
          )}
          {user && (
            <div className="mt-4 grid grid-cols-3 rounded-xl bg-[#F6F7F9] py-3 text-center">
              <Link to="/my/reservations"><b className="text-[18px]">{counts.res}</b><p className="text-[12.5px] text-[#6B7280]">진행중 예약</p></Link>
              <Link to="/my/favorites" className="border-x border-[#E5E7EB]"><b className="text-[18px]">{counts.fav}</b><p className="text-[12.5px] text-[#6B7280]">찜한 샵</p></Link>
              <Link to="/my/coupons"><b className="text-[18px] text-[var(--pa-red)]">{counts.coupon}</b><p className="text-[12.5px] text-[#6B7280]">쿠폰</p></Link>
            </div>
          )}
        </div>

        {user?.role === 'BUSINESS' && (
          <div className="bg-white rounded-2xl px-4">
            <MenuRow to="/business/shops" icon={<IconStore size={21} />} label="내 샵 관리" />
            <MenuRow to="/business/reservations" icon={<IconCalendarCheck size={21} />} label="받은 예약" />
          </div>
        )}
        {user?.role === 'ADMIN' && (
          <div className="bg-white rounded-2xl px-4"><MenuRow to="/admin/shops" icon={<IconStore size={21} />} label="관리자 · 샵 승인" /></div>
        )}

        <div className="bg-white rounded-2xl px-4">
          <MenuRow to="/notices" icon={<IconMegaphone size={21} />} label="공지사항" />
          <MenuRow to="/notifications" icon={<IconBell size={21} />} label="알림" />
          <MenuRow to="/my/favorites" icon={<IconHeart size={21} />} label="찜한 샵" />
          <MenuRow to="/my/recent" icon={<IconEye size={21} />} label="최근 본 샵" />
          <MenuRow to="/my/reviews" icon={<IconPencil size={21} />} label="내가 쓴 후기" />
          <MenuRow to={user ? '/my/reservations' : '/reservations/lookup'} icon={<IconCalendarCheck size={21} />} label="예약내역 조회" />
          <MenuRow to="/my/coupons" icon={<IconCoupon size={21} />} label="쿠폰함" />
        </div>
        <div className="bg-white rounded-2xl px-4">
          <MenuRow to="/talk" icon={<IconEditSquare size={21} />} label="포켓톡 (후기·자유게시판)" />
          <MenuRow to={user?.role === 'BUSINESS' ? '/business/shops/new' : '/register/business'} icon={<IconHandshake size={21} />} label="샵 입점 신청" sub="사장님" />
        </div>
      </div>
    </div>
  );
}

function needLogin(nav: ReturnType<typeof useNavigate>, from: string) {
  return <Empty icon={<IconUser size={28} />} title="로그인이 필요해요" action={<button onClick={() => nav('/login', { state: { from } })} className="h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white font-semibold">로그인하기</button>} />;
}

const STATUS_CLS: Record<string, string> = {
  REQUESTED: 'bg-[#FFF6E5] text-[#B76E00]', CONFIRMED: 'bg-[#EAF2FF] text-[var(--pa-blue)]', COMPLETED: 'bg-[#EAF7EE] text-[#1F8A4C]',
  REJECTED: 'bg-[#F2F3F5] text-[#6B7280]', CANCELLED: 'bg-[#F2F3F5] text-[#6B7280]', NOSHOW: 'bg-[#FDECEC] text-[var(--pa-red)]',
};

export function ReservationCard({ r, onCancel, onReview }: { r: any; onCancel?: () => void; onReview?: () => void }) {
  const past = new Date(r.startsAt).getTime() < Date.now();
  const canCancel = ['REQUESTED', 'CONFIRMED'].includes(r.status) && !past;
  const canReview = ['CONFIRMED', 'COMPLETED'].includes(r.status) && past && r.hasReview === false;
  const when = new Date(r.startsAt);
  return (
    <div className="bg-white rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <span className={`px-2 py-1 rounded-md text-[12.5px] font-semibold ${STATUS_CLS[r.status] ?? ''}`}>{r.statusLabel}</span>
        <span className="text-[12.5px] text-[#9AA0A8]">예약번호 {r.code}</span>
      </div>
      <Link to={`/shops/${r.shop?.id}`} className="mt-3 flex gap-3">
        <ShopImage src={r.shop?.image} alt={r.shop?.name ?? ''} className="w-[64px] h-[64px] rounded-xl flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-[16px] font-bold truncate">{r.shop?.name}</p>
          <p className="mt-0.5 text-[13.5px] text-[#555] flex items-center gap-1"><IconClock size={15} />{when.getMonth() + 1}월 {when.getDate()}일 {r.time}</p>
          <p className="mt-0.5 text-[13px] text-[#8B8F98] truncate">{r.items.map((i: any) => `${i.name} ${i.count}명`).join(', ')}</p>
        </div>
      </Link>
      <div className="mt-3 flex items-center justify-between text-[14px]">
        <span className="text-[#6B7280]">현장결제 예정</span>
        <b>{r.discount > 0 && <s className="mr-1 text-[12.5px] font-normal text-[#B0B4BC]">{won(r.totalPrice)}</s>}{won(r.finalPrice)}</b>
      </div>
      {(canCancel || canReview || r.shop?.phone) && (
        <div className="mt-3 flex gap-2">
          {r.shop?.phone && <a href={`tel:${r.shop.phone}`} className="flex-1 h-10 rounded-lg border border-[#E3E5E9] text-[14px] flex items-center justify-center">샵에 전화</a>}
          {canCancel && onCancel && <button onClick={onCancel} className="flex-1 h-10 rounded-lg border border-[#E3E5E9] text-[14px] text-[#555]">예약 취소</button>}
          {canReview && onReview && <button onClick={onReview} className="flex-1 h-10 rounded-lg bg-[var(--pa-red)] text-white text-[14px] font-semibold">후기 쓰기</button>}
        </div>
      )}
    </div>
  );
}

function ReviewSheet({ r, onClose, onDone }: { r: any; onClose: () => void; onDone: () => void }) {
  const [stars, setStars] = useState(5);
  const [content, setContent] = useState('');
  const [kw, setKw] = useState<string[]>([]);
  const [all, setAll] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get(`/shops/${r.shopId}/slots`).then(x => setAll(x.data.keywords)).catch(() => {}); }, [r.shopId]);
  async function save() {
    setBusy(true); setErr('');
    try { await api.post(`/reservations/${r.id}/review`, { stars, content, keywords: kw }); onDone(); }
    catch (e: any) { setErr(e?.response?.data?.error || '저장하지 못했어요'); }
    finally { setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-[90] bg-black/40 flex items-end justify-center" onClick={onClose}>
      <div className="w-full max-w-[480px] max-h-[90vh] overflow-y-auto bg-white rounded-t-[22px] p-5 pb-[calc(20px+env(safe-area-inset-bottom))]" onClick={e => e.stopPropagation()}>
        <p className="text-[18px] font-bold">{r.shop?.name} 어떠셨어요?</p>
        <div className="mt-4 flex justify-center gap-2">
          {[1, 2, 3, 4, 5].map(i => <button key={i} onClick={() => setStars(i)} aria-label={`${i}점`}><IconStar size={38} className={i <= stars ? 'text-[#FFB020]' : 'text-[#E3E5E9]'} /></button>)}
        </div>
        <p className="mt-1 text-center text-[13px] text-[#8B8F98]">{stars * 2}점 / 10점</p>
        <p className="mt-4 text-[15px] font-semibold">이런 점이 좋았어요 <span className="text-[12.5px] font-normal text-[#8B8F98]">(여러 개 고를 수 있어요)</span></p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {all.map(k => (
            <button key={k} onClick={() => setKw(x => (x.includes(k) ? x.filter(y => y !== k) : x.length < 8 ? [...x, k] : x))}
              className={`px-2.5 py-1.5 rounded-lg text-[13px] border ${kw.includes(k) ? 'border-[var(--pa-red)] bg-[#FFF3F3] text-[var(--pa-red)] font-semibold' : 'border-[#E3E5E9] text-[#444]'}`}>{k}</button>
          ))}
        </div>
        <textarea value={content} onChange={e => setContent(e.target.value.slice(0, 1000))} rows={5} placeholder="관리는 어땠는지, 다른 손님에게 도움이 될 얘기를 10자 이상 남겨 주세요" className="mt-4 w-full rounded-xl bg-[#F6F7F9] p-3 text-[15px] outline-none resize-none" />
        <p className="text-right text-[12px] text-[#9AA0A8]">{content.length}/1000</p>
        {err && <p className="text-[13.5px] text-[var(--pa-red)]">{err}</p>}
        <button disabled={busy || content.trim().length < 10} onClick={save} className="mt-3 w-full h-12 rounded-xl bg-[var(--pa-red)] text-white text-[16px] font-bold disabled:bg-[#D9DCE1]">{busy ? '저장 중…' : '후기 남기기'}</button>
      </div>
    </div>
  );
}

export function MyReservations() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState<any[] | null>(null);
  const [tab, setTab] = useState<'now' | 'past'>('now');
  const [writing, setWriting] = useState<any>(null);
  const [confirm, setConfirm] = useState<any>(null);
  const load = () => api.get('/reservations/my').then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!loading && !user) return <div><PageHeader title="예약내역" />{needLogin(nav, '/my/reservations')}<p className="text-center text-[14px]"><Link to="/reservations/lookup" className="underline text-[#555]">비회원 예약 조회</Link></p></div>;

  const now = (list ?? []).filter(r => ['REQUESTED', 'CONFIRMED'].includes(r.status) && new Date(r.startsAt).getTime() > Date.now() - 3 * 3600e3);
  const past = (list ?? []).filter(r => !now.includes(r));
  const shown = tab === 'now' ? now : past;

  return (
    <div className="min-h-screen bg-[var(--pa-bg)]">
      <PageHeader title="예약내역" />
      <div className="bg-white flex border-b border-[#EEF0F3]">
        {([['now', `진행중 ${now.length}`], ['past', '지난 예약']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 h-12 text-[15px] ${tab === k ? 'font-bold shadow-[inset_0_-2px_0_#111]' : 'text-[#8B8F98]'}`}>{l}</button>
        ))}
      </div>
      <div className="p-4 space-y-3">
        {list === null ? [0, 1].map(i => <Skeleton key={i} className="h-40" />)
          : shown.length ? shown.map(r => <ReservationCard key={r.id} r={r} onCancel={() => setConfirm(r)} onReview={() => setWriting(r)} />)
            : <Empty icon={<IconCalendarCheck size={28} />} title={tab === 'now' ? '진행중인 예약이 없어요' : '지난 예약이 없어요'} action={<Link to="/nearby" className="h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white font-semibold flex items-center">내 주변 샵 보기</Link>} />}
      </div>
      {writing && <ReviewSheet r={writing} onClose={() => setWriting(null)} onDone={() => { setWriting(null); load(); }} />}
      {confirm && (
        <div className="fixed inset-0 z-[90] bg-black/40 flex items-center justify-center px-8" onClick={() => setConfirm(null)}>
          <div className="w-full max-w-[340px] bg-white rounded-2xl p-5" onClick={e => e.stopPropagation()}>
            <p className="text-[17px] font-bold">예약을 취소할까요?</p>
            <p className="mt-2 text-[14px] text-[#6B7280]">{confirm.shop?.name} · {confirm.time}<br />취소하면 받은 쿠폰은 다시 쓸 수 있어요.</p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setConfirm(null)} className="flex-1 h-11 rounded-xl bg-[#F1F2F4]">닫기</button>
              <button onClick={async () => { await api.post(`/reservations/${confirm.id}/cancel`).catch(() => {}); setConfirm(null); load(); }} className="flex-1 h-11 rounded-xl bg-[var(--pa-red)] text-white font-semibold">취소하기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReservationLookup() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [r, setR] = useState<any>(null);
  const [err, setErr] = useState('');
  async function find(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setR(null);
    try { const x = await api.get(`/reservations/lookup?phone=${encodeURIComponent(phone)}&code=${encodeURIComponent(code)}`); setR(x.data); }
    catch (e: any) { setErr(e?.response?.data?.error || '찾지 못했어요'); }
  }
  async function cancel() {
    try { await api.post(`/reservations/${r.id}/cancel`, { phone, code }); setR({ ...r, status: 'CANCELLED', statusLabel: '취소됨' }); }
    catch (e: any) { setErr(e?.response?.data?.error || '취소하지 못했어요'); }
  }
  return (
    <div className="min-h-screen bg-[var(--pa-bg)]">
      <PageHeader title="비회원 예약 조회" />
      <form onSubmit={find} className="m-4 bg-white rounded-2xl p-5 space-y-3">
        <input value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))} inputMode="numeric" placeholder="휴대폰 번호 (- 없이)" className="w-full h-12 rounded-xl border border-[#E3E5E9] px-3.5 outline-none focus:border-[var(--pa-red)]" />
        <input value={code} onChange={e => setCode(e.target.value.toUpperCase().slice(0, 6))} placeholder="예약번호 6자리" className="w-full h-12 rounded-xl border border-[#E3E5E9] px-3.5 outline-none tracking-[0.2em] focus:border-[var(--pa-red)]" />
        {err && <p className="text-[13.5px] text-[var(--pa-red)]">{err}</p>}
        <button className="w-full h-12 rounded-xl bg-[var(--pa-red)] text-white font-bold">조회하기</button>
        <p className="text-[12.5px] text-[#8B8F98]">번호는 예약일 다음날 지워져서, 그 뒤로는 조회가 안 돼요.</p>
      </form>
      {r && <div className="px-4"><ReservationCard r={r} onCancel={cancel} /></div>}
    </div>
  );
}

function useCards(path: string | null, deps: unknown[] = []) {
  const [list, setList] = useState<ShopCardData[] | null>(null);
  useEffect(() => {
    if (!path) { setList([]); return; }
    api.get(path).then(r => setList(Array.isArray(r.data) ? r.data : r.data.shops)).catch(() => setList([]));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return list;
}

export function MyFavorites() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const { here } = useHere();
  const list = useCards(user ? `/shops/my/favorites?${hereQuery(here)}` : null, [user, here.lat]);
  return (
    <div className="min-h-screen bg-white">
      <PageHeader title="찜한 샵" />
      {!loading && !user ? needLogin(nav, '/my/favorites') : (
        <div className="px-4">
          {list === null ? <Skeleton className="h-24 my-3" /> : list.length ? list.map(s => <ShopListItem key={s.id} s={s} />)
            : <Empty icon={<IconHeart size={28} />} title="찜한 샵이 없어요" desc="샵 화면 오른쪽 위 하트를 눌러 담아 보세요" />}
        </div>
      )}
    </div>
  );
}

export function MyRecent() {
  const { here } = useHere();
  const ids = getRecent();
  const list = useCards(ids.length ? `/shops?ids=${ids.join(',')}&limit=30&${hereQuery(here)}` : null, [here.lat]);
  const sorted = list ? ids.map(id => list.find(s => s.id === id)).filter(Boolean) as ShopCardData[] : null;
  return (
    <div className="min-h-screen bg-white">
      <PageHeader title="최근 본 샵" right={ids.length ? <button onClick={() => { localStorage.removeItem('pa_recent'); window.location.reload(); }} className="text-[13px] text-[#8B8F98] pr-2">전체삭제</button> : undefined} />
      <div className="px-4">
        {sorted === null ? <Skeleton className="h-24 my-3" /> : sorted.length ? sorted.map(s => <ShopListItem key={s.id} s={s} />)
          : <Empty icon={<IconEye size={28} />} title="최근 본 샵이 없어요" />}
      </div>
    </div>
  );
}

export function MyReviews() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState<any[] | null>(null);
  const load = () => api.get('/shop-reviews/my').then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="min-h-screen bg-[var(--pa-bg)]">
      <PageHeader title="내가 쓴 후기" />
      {!loading && !user ? needLogin(nav, '/my/reviews') : (
        <div className="p-4 space-y-3">
          {list === null ? <Skeleton className="h-32" /> : list.length ? list.map(r => (
            <div key={r.id} className="bg-white rounded-2xl p-4">
              <div className="flex justify-between items-start">
                <Link to={`/shops/${r.shop.id}`} className="text-[15.5px] font-bold">{r.shop.area} {r.shop.name}</Link>
                <button onClick={async () => { if (window.confirm('후기를 지울까요?')) { await api.delete(`/shop-reviews/${r.id}`); load(); } }} className="text-[#9AA0A8]" aria-label="삭제"><IconTrash size={19} /></button>
              </div>
              <div className="mt-1 flex items-center gap-1.5">{stars10(r.rating)}<span className="text-[12.5px] text-[#9AA0A8]">{new Date(r.createdAt).toLocaleDateString('ko-KR')}</span></div>
              <p className="mt-2 text-[14.5px] text-[#333] whitespace-pre-line">{r.content}</p>
            </div>
          )) : <Empty icon={<IconPencil size={28} />} title="아직 쓴 후기가 없어요" desc="방문한 예약에서 후기를 남길 수 있어요" />}
        </div>
      )}
    </div>
  );
}

export function MyCoupons() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState<any[] | null>(null);
  useEffect(() => { if (user) api.get('/shops/my/coupons').then(r => setList(r.data)).catch(() => setList([])); }, [user]);
  return (
    <div className="min-h-screen bg-[var(--pa-bg)]">
      <PageHeader title="쿠폰함" />
      {!loading && !user ? needLogin(nav, '/my/coupons') : (
        <div className="p-4 space-y-3">
          <p className="text-[13px] text-[#6B7280]">샵 화면에서 받은 쿠폰은 그 샵을 예약할 때 자동으로 적용돼요.</p>
          {list === null ? <Skeleton className="h-24" /> : list.length ? list.map(c => (
            <Link key={c.id} to={`/shops/${c.shop.id}`} className={`flex rounded-2xl overflow-hidden bg-white ${c.usedAt ? 'opacity-50' : ''}`}>
              <div className="w-[92px] bg-[var(--pa-red)] text-white flex flex-col items-center justify-center"><b className="text-[26px]">{c.pct}%</b><span className="text-[11px]">할인</span></div>
              <div className="flex-1 p-4 border-y border-r border-dashed border-[#E3E5E9] rounded-r-2xl">
                <p className="text-[15.5px] font-bold">{c.shop.area} {c.shop.name}</p>
                <p className="mt-1 text-[13px] text-[#8B8F98]">{c.usedAt ? '사용 완료' : '앱 예약 시 자동 적용'}</p>
              </div>
            </Link>
          )) : <Empty icon={<IconCoupon size={28} />} title="받은 쿠폰이 없어요" desc="샵 코스정보의 '쿠폰받기'를 눌러 보세요" action={<Link to="/" className="h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white font-semibold flex items-center">샵 둘러보기</Link>} />}
        </div>
      )}
    </div>
  );
}

export function ShopReviews() {
  const { id } = useParams<{ id: string }>();
  const [list, setList] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  useEffect(() => { api.get(`/shops/${id}/reviews?page=1`).then(r => { setList(r.data.reviews); setTotal(r.data.total); }); }, [id]);
  async function more() {
    setLoadingMore(true);
    const r = await api.get(`/shops/${id}/reviews?page=${page + 1}`);
    setList(l => [...l, ...r.data.reviews]); setPage(p => p + 1); setLoadingMore(false);
  }
  return (
    <div className="min-h-screen bg-white">
      <PageHeader title={`후기 ${total}개`} />
      <div className="px-4 divide-y divide-[#F0F1F4]">
        {list.map(r => (
          <div key={r.id} className="py-4">
            <p className="text-[13px] text-[#8B8F98]"><b className="text-[#333]">{r.name}</b> 님 · {new Date(r.createdAt).toLocaleDateString('ko-KR')}</p>
            <div className="mt-1.5 flex items-center gap-1.5">{stars10(r.rating)}<b className="text-[14px]">{r.rating}</b></div>
            <p className="mt-2 text-[14.5px] text-[#333] whitespace-pre-line">{r.content}</p>
            {!!r.keywords.length && <div className="mt-2 flex flex-wrap gap-1.5">{r.keywords.map((k: string) => <span key={k} className="px-2 py-1 rounded-md bg-[#F4F5F7] text-[12.5px] text-[#555]">{k}</span>)}</div>}
          </div>
        ))}
      </div>
      {list.length < total && <div className="p-4"><button disabled={loadingMore} onClick={more} className="w-full h-11 rounded-xl border border-[#E3E5E9]">{loadingMore ? '불러오는 중…' : '후기 더보기'}</button></div>}
    </div>
  );
}
