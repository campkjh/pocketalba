// 사장님: 예약 관리 (확정 대기·확정·지난 예약)
import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../../lib/api';
import { toast } from '../../../lib/toast';
import { useAuth } from '../../../contexts/AuthContext';
import { IconCalendar, IconPhone, IconStore } from '../../icons';
import { won } from '../../lib';
import { Chip, Empty, PageHeader, Skeleton } from '../../ui';

type Status = 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'NOSHOW' | 'REJECTED' | 'CANCELLED';

interface Reservation {
  id: string;
  code: string;
  date: string;
  time: string;
  startsAt: string;
  items: { name: string; count: number }[];
  totalPrice: number;
  discount: number;
  finalPrice: number;
  request: string;
  status: Status;
  statusLabel: string;
  phone: string | null;
  isMember: boolean;
  shop?: { id: string; name: string; area: string };
}

const TABS = [
  { key: 'REQUESTED', label: '확정 대기' },
  { key: 'CONFIRMED', label: '확정' },
  { key: 'PAST', label: '지난 예약' },
] as const;
type TabKey = typeof TABS[number]['key'];
const PAST: Status[] = ['COMPLETED', 'NOSHOW', 'REJECTED', 'CANCELLED'];

const STATUS_CLS: Record<Status, string> = {
  REQUESTED: 'bg-[#FFF6E5] text-[#B76E00]',
  CONFIRMED: 'bg-[#EAF1FF] text-[var(--pa-blue)]',
  COMPLETED: 'bg-[#EAF7EE] text-[#1E8E3E]',
  NOSHOW: 'bg-[#FFF1F2] text-[var(--pa-red)]',
  REJECTED: 'bg-[#F2F3F6] text-[#6B7280]',
  CANCELLED: 'bg-[#F2F3F6] text-[#6B7280]',
};

const DONE_MSG: Partial<Record<Status, string>> = {
  CONFIRMED: '예약을 확정했어요', REJECTED: '예약을 거절했어요', COMPLETED: '이용 완료로 바꿨어요', NOSHOW: '노쇼로 표시했어요', CANCELLED: '예약을 취소했어요',
};

function errMsg(e: unknown, fallback: string) {
  return (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** 실제 방문 시각 (KST) → '12/7(일) 02:00' */
function whenLabel(r: Reservation) {
  const d = new Date(new Date(r.startsAt).getTime() + 9 * 3600 * 1000);
  if (Number.isNaN(d.getTime())) return `${r.date} ${r.time}`;
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEK[d.getUTCDay()]}) ${r.time}`;
}

function telLabel(p: string) {
  return p.replace(/^(\d{2,3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
}

export default function OwnerReservations() {
  const { user, loading: authLoading } = useAuth();
  const canSee = user?.role === 'BUSINESS' || user?.role === 'ADMIN';
  const [params, setParams] = useSearchParams();
  const shopId = params.get('shopId') ?? '';
  const [tab, setTab] = useState<TabKey>('REQUESTED');
  const [list, setList] = useState<Reservation[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Reservation | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    const q = new URLSearchParams();
    if (tab !== 'PAST') q.set('status', tab);
    if (shopId) q.set('shopId', shopId);
    return api.get(`/reservations/owner?${q}`)
      .then(r => {
        let rows: Reservation[] = r.data;
        if (tab === 'PAST') rows = rows.filter(x => PAST.includes(x.status)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
        setList(rows);
      })
      .catch(() => setList(l => l ?? []));
  }, [tab, shopId]);

  useEffect(() => {
    if (!canSee) return;
    setList(null);
    load();
    // 화면을 보고 있는 동안 30초마다 새로 받아 옴
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 30000);
    const onVis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [canSee, load]);

  async function change(r: Reservation, status: Status, memo?: string) {
    setBusy(r.id);
    try {
      await api.patch(`/reservations/${r.id}/status`, { status, memo: memo || undefined });
      toast.success(DONE_MSG[status] ?? '바꿨어요');
      setRejecting(null);
      setReason('');
    } catch (e) {
      toast.error(errMsg(e, '잠시 후 다시 시도해 주세요'));
    } finally {
      setBusy(null);
      load();
    }
  }

  if (authLoading) {
    return <div className="bg-white min-h-screen"><PageHeader title="예약 관리" /><div className="p-4 space-y-3"><Skeleton className="h-40" /></div></div>;
  }
  if (!canSee) {
    return (
      <div className="bg-white min-h-screen">
        <PageHeader title="예약 관리" />
        <Empty icon={<IconStore size={30} />} title="사장님 전용 화면이에요" desc="사장님 회원으로 로그인하면 들어온 예약을 볼 수 있어요."
          action={<Link to="/login" className="h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white text-[15px] font-semibold flex items-center">로그인</Link>} />
      </div>
    );
  }

  const shopName = shopId ? list?.find(r => r.shop?.id === shopId)?.shop?.name : null;
  const btn = 'flex-1 h-11 rounded-xl text-[15px] font-semibold disabled:opacity-50';

  return (
    <div className="bg-[var(--pa-bg)] min-h-screen pb-10">
      <PageHeader title="예약 관리" />

      <div className="bg-white px-4 pt-3 pb-3 sticky top-[54px] z-30 border-b border-[#F0F1F4]">
        <div className="flex gap-2">
          {TABS.map(t => <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>{t.label}</Chip>)}
        </div>
        {shopId && (
          <p className="mt-2.5 flex items-center justify-between text-[13px] text-[#6B7280]">
            <span className="truncate">{shopName ? `${shopName} 예약만 보고 있어요` : '한 샵의 예약만 보고 있어요'}</span>
            <button onClick={() => { params.delete('shopId'); setParams(params, { replace: true }); }} className="flex-shrink-0 text-[var(--pa-blue)] font-semibold">전체 보기</button>
          </p>
        )}
      </div>

      <div className="px-4 pt-3 space-y-3">
        {list == null && <><Skeleton className="h-44" /><Skeleton className="h-44" /></>}
        {list?.length === 0 && (
          <div className="rounded-2xl bg-white border border-[#EEF0F3]">
            <Empty icon={<IconCalendar size={30} />}
              title={tab === 'REQUESTED' ? '확정을 기다리는 예약이 없어요' : tab === 'CONFIRMED' ? '확정된 예약이 없어요' : '지난 예약이 없어요'}
              desc={tab === 'REQUESTED' ? '새 예약이 들어오면 알림으로 알려 드려요.' : undefined} />
          </div>
        )}
        {list?.map(r => (
          <div key={r.id} className="rounded-2xl bg-white border border-[#EEF0F3] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[17px] font-bold text-[#111]">{whenLabel(r)}</p>
                <p className="mt-0.5 text-[13.5px] text-[#8B8F98] truncate">{r.shop?.name}{r.shop?.area ? ` · ${r.shop.area}` : ''} · 예약번호 {r.code}</p>
              </div>
              <span className={`flex-shrink-0 px-2 py-[3px] rounded text-[12px] font-semibold ${STATUS_CLS[r.status] ?? STATUS_CLS.REJECTED}`}>{r.statusLabel}</span>
            </div>

            <div className="mt-3 rounded-xl bg-[#F7F8FA] px-3 py-2.5 space-y-1">
              {r.items.map((it, i) => (
                <p key={i} className="text-[14.5px] text-[#333]">{it.name} <span className="text-[#8B8F98]">× {it.count}명</span></p>
              ))}
              <p className="pt-1 text-[14.5px]">
                {r.discount > 0 && <span className="mr-1.5 text-[#B0B4BC] line-through">{won(r.totalPrice)}</span>}
                <b className="text-[#111] font-bold">{won(r.finalPrice)}</b>
                {r.discount > 0 && <span className="ml-1.5 text-[12.5px] text-[var(--pa-red)]">쿠폰 {won(r.discount)} 할인</span>}
              </p>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {r.phone
                ? <a href={`tel:${r.phone}`} className="flex items-center gap-1 text-[15px] font-semibold text-[var(--pa-blue)]"><IconPhone size={17} /> {telLabel(r.phone)}</a>
                : <span className="text-[14px] text-[#8B8F98]">번호 없음</span>}
              <span className={`px-1.5 py-[2px] rounded text-[11.5px] font-semibold ${r.isMember ? 'bg-[#EAF1FF] text-[var(--pa-blue)]' : 'bg-[#F2F3F6] text-[#6B7280]'}`}>
                {r.isMember ? '회원' : '비회원'}
              </span>
            </div>

            {r.request && (
              <p className="mt-2.5 text-[14px] text-[#444] leading-relaxed whitespace-pre-line"><span className="text-[#8B8F98]">요청사항 · </span>{r.request}</p>
            )}

            {r.status === 'REQUESTED' && (
              <div className="mt-3.5 flex gap-2">
                <button disabled={busy === r.id} onClick={() => { setRejecting(r); setReason(''); }} className={`${btn} border border-[#E3E5E9] text-[#333]`}>거절</button>
                <button disabled={busy === r.id} onClick={() => change(r, 'CONFIRMED')} className={`${btn} bg-[var(--pa-red)] text-white`}>확정</button>
              </div>
            )}
            {r.status === 'CONFIRMED' && (
              <div className="mt-3.5 flex gap-2">
                <button disabled={busy === r.id} onClick={() => change(r, 'CANCELLED')} className={`${btn} border border-[#E3E5E9] text-[#6B7280]`}>취소</button>
                <button disabled={busy === r.id} onClick={() => change(r, 'NOSHOW')} className={`${btn} border border-[#E3E5E9] text-[var(--pa-red)]`}>노쇼</button>
                <button disabled={busy === r.id} onClick={() => change(r, 'COMPLETED')} className={`${btn} bg-[#2B2F36] text-white`}>이용완료</button>
              </div>
            )}
          </div>
        ))}
      </div>

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setRejecting(null)}>
          <div className="w-full max-w-[480px] rounded-t-2xl bg-white px-4 pt-5 pb-[calc(16px+env(safe-area-inset-bottom))]" onClick={e => e.stopPropagation()}>
            <p className="text-[17px] font-bold text-[#111]">이 예약을 거절할까요?</p>
            <p className="mt-1 text-[13.5px] text-[#8B8F98]">{whenLabel(rejecting)} · 사유를 적으면 손님에게 같이 알려 드려요.</p>
            <input autoFocus value={reason} maxLength={80} onChange={e => setReason(e.target.value)}
              placeholder="예) 그 시간은 예약이 꽉 찼어요 (선택)"
              className="mt-3 w-full h-12 px-3.5 rounded-xl border border-[#E3E5E9] text-[16px] placeholder:text-[#B0B4BC] focus:outline-none focus:border-[#2B2F36]" />
            <div className="mt-4 flex gap-2">
              <button onClick={() => setRejecting(null)} className={`${btn} h-12 border border-[#E3E5E9] text-[#333]`}>돌아가기</button>
              <button disabled={busy === rejecting.id} onClick={() => change(rejecting, 'REJECTED', reason.trim())} className={`${btn} h-12 bg-[var(--pa-red)] text-white`}>거절하기</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
