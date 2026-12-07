// 사장님: 내 샵 목록 (심사 상태·확정 대기·숨기기)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../lib/api';
import { toast } from '../../../lib/toast';
import { useAuth } from '../../../contexts/AuthContext';
import { IconCalendar, IconEye, IconPencil, IconPlus, IconStore } from '../../icons';
import { Empty, PageHeader, Rating, ShopImage, Skeleton } from '../../ui';

interface OwnerShop {
  id: string;
  name: string;
  region: string;
  district: string;
  area: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';
  rejectReason: string | null;
  ratingSum: number;
  reviewCount: number;
  images: string[];
  pendingCount: number;
}

const STATUS: Record<OwnerShop['status'], { label: string; cls: string }> = {
  PENDING: { label: '심사중', cls: 'bg-[#FFF6E5] text-[#B76E00]' },
  APPROVED: { label: '노출중', cls: 'bg-[#EAF7EE] text-[#1E8E3E]' },
  REJECTED: { label: '반려', cls: 'bg-[#FFF1F2] text-[var(--pa-red)]' },
  HIDDEN: { label: '숨김', cls: 'bg-[#F2F3F6] text-[#6B7280]' },
};

function errMsg(e: unknown, fallback: string) {
  return (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;
}

export default function OwnerShops() {
  const { user, loading: authLoading } = useAuth();
  const isOwner = user?.role === 'BUSINESS';
  const [shops, setShops] = useState<OwnerShop[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  function load() {
    api.get('/owner/shops').then(r => setShops(r.data)).catch(() => setShops([]));
  }

  useEffect(() => { if (isOwner) load(); }, [isOwner]);

  async function toggleHidden(s: OwnerShop) {
    const hide = s.status === 'APPROVED';
    setBusy(s.id);
    try {
      await api.patch(`/owner/shops/${s.id}/visibility`, { hidden: hide });
      toast.success(hide ? '샵을 잠시 숨겼어요' : '샵이 다시 보여요');
      load();
    } catch (e) {
      toast.error(errMsg(e, '잠시 후 다시 시도해 주세요'));
    } finally {
      setBusy(null);
    }
  }

  if (authLoading) {
    return (
      <div className="bg-white min-h-screen">
        <PageHeader title="내 샵 관리" />
        <div className="p-4 space-y-3"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      </div>
    );
  }

  if (!isOwner) {
    return (
      <div className="bg-white min-h-screen">
        <PageHeader title="내 샵 관리" />
        <Empty
          icon={<IconStore size={30} />}
          title="사장님 전용 화면이에요"
          desc={'사장님 회원으로 가입하면 샵을 등록할 수 있어요.\n이미 가입하셨다면 로그인해 주세요.'}
          action={
            <div className="flex gap-2">
              <Link to="/login" className="h-11 px-5 rounded-xl border border-[#E3E5E9] text-[15px] font-semibold text-[#333] flex items-center">로그인</Link>
              <Link to="/register/business" className="h-11 px-5 rounded-xl bg-[var(--pa-red)] text-white text-[15px] font-semibold flex items-center">사장님 가입하기</Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="bg-[var(--pa-bg)] min-h-screen pb-10">
      <PageHeader title="내 샵 관리" right={<Link to="/business/reservations" className="text-[14px] font-semibold text-[var(--pa-red)] px-1">예약</Link>} />

      <div className="px-4 pt-4">
        <Link to="/business/shops/new" className="h-12 rounded-xl bg-[var(--pa-red)] text-white text-[16px] font-bold flex items-center justify-center gap-1.5">
          <IconPlus size={18} /> 샵 등록하기
        </Link>
      </div>

      <div className="px-4 pt-4 space-y-3">
        {shops == null && <><Skeleton className="h-44" /><Skeleton className="h-44" /></>}
        {shops?.length === 0 && (
          <div className="rounded-2xl bg-white border border-[#EEF0F3]">
            <Empty icon={<IconStore size={30} />} title="아직 등록한 샵이 없어요" desc={'샵을 등록하면 관리자가 확인한 뒤\n손님에게 보여 드려요.'} />
          </div>
        )}
        {shops?.map(s => {
          const st = STATUS[s.status] ?? STATUS.PENDING;
          const rating = s.reviewCount ? Math.round((s.ratingSum / s.reviewCount) * 10) / 10 : 0;
          return (
            <div key={s.id} className="rounded-2xl bg-white border border-[#EEF0F3] overflow-hidden">
              <div className="flex gap-3 p-3.5">
                <div className="w-[84px] h-[84px] rounded-xl overflow-hidden flex-shrink-0">
                  <ShopImage src={s.images[0]} alt={`${s.name} 매장`} className="w-full h-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-1.5 py-[2px] rounded text-[11.5px] font-semibold ${st.cls}`}>{st.label}</span>
                    <span className="text-[12.5px] text-[#8B8F98] truncate">{s.region} {s.district} {s.area}</span>
                  </div>
                  <p className="mt-1 text-[16px] font-bold text-[#111] truncate">{s.name}</p>
                  <p className="mt-1"><Rating value={rating} count={s.reviewCount} /></p>
                </div>
              </div>

              {s.status === 'REJECTED' && (
                <p className="mx-3.5 mb-3 rounded-xl bg-[#FFF5F5] px-3 py-2.5 text-[13.5px] text-[#B4232C] leading-relaxed">
                  반려 사유: {s.rejectReason || '기준에 맞지 않아요'}<br />
                  <span className="text-[#8B8F98]">내용을 고쳐서 저장하면 다시 심사해 드려요.</span>
                </p>
              )}
              {s.status === 'PENDING' && (
                <p className="mx-3.5 mb-3 rounded-xl bg-[#F7F8FA] px-3 py-2.5 text-[13.5px] text-[#6B7280]">관리자가 확인하고 있어요. 승인되면 알림으로 알려 드릴게요.</p>
              )}

              {s.pendingCount > 0 && (
                <Link to={`/business/reservations?shopId=${s.id}`}
                  className="mx-3.5 mb-3 flex items-center justify-between rounded-xl bg-[#FFF1F2] px-3 py-2.5">
                  <span className="flex items-center gap-1.5 text-[14px] font-semibold text-[var(--pa-red)]"><IconCalendar size={17} /> 확정 대기 {s.pendingCount}건</span>
                  <span className="text-[13px] text-[var(--pa-red)]">확인하기 ›</span>
                </Link>
              )}

              <div className="flex border-t border-[#F0F1F4] text-[14px] text-[#333]">
                <Link to={`/business/shops/${s.id}/edit`} className="flex-1 h-11 flex items-center justify-center gap-1"><IconPencil size={16} /> 수정</Link>
                <Link to={`/shops/${s.id}`} className="flex-1 h-11 flex items-center justify-center gap-1 border-l border-[#F0F1F4]"><IconEye size={16} /> 손님 화면 보기</Link>
                {(s.status === 'APPROVED' || s.status === 'HIDDEN') && (
                  <button disabled={busy === s.id} onClick={() => toggleHidden(s)}
                    className="flex-1 h-11 flex items-center justify-center border-l border-[#F0F1F4] disabled:opacity-50">
                    {s.status === 'APPROVED' ? '숨기기' : '다시 보이기'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
