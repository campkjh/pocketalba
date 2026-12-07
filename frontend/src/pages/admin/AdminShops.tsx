// 관리자: 샵 심사·숨김·프리미엄·맨 위로
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';
import { toast } from '../../lib/toast';

type Status = 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';

interface AdminShop {
  id: string;
  name: string;
  region: string;
  district: string;
  area: string;
  status: Status;
  rejectReason: string | null;
  isPremium: boolean;
  jumpedAt: string | null;
  createdAt: string;
  images: string[];
  categories: string[];
  owner: { email: string } | null;
  courses: { id: string; group: string; name: string; minutes: number; price: number; salePrice: number }[];
  _count: { reservations: number };
}

const FILTERS: { value: Status | ''; label: string }[] = [
  { value: 'PENDING', label: '심사중' },
  { value: 'APPROVED', label: '노출중' },
  { value: 'REJECTED', label: '반려' },
  { value: 'HIDDEN', label: '숨김' },
  { value: '', label: '전체' },
];

const BADGE: Record<Status, { label: string; cls: string }> = {
  PENDING: { label: '심사중', cls: 'bg-amber-50 text-amber-700' },
  APPROVED: { label: '노출중', cls: 'bg-green-50 text-green-700' },
  REJECTED: { label: '반려', cls: 'bg-red-50 text-red-600' },
  HIDDEN: { label: '숨김', cls: 'bg-gray-100 text-gray-500' },
};

function errMsg(e: unknown, fallback: string) {
  return (e as { response?: { data?: { error?: string } } })?.response?.data?.error || fallback;
}

function courseSummary(cs: AdminShop['courses']) {
  if (!cs.length) return '코스 없음';
  const min = Math.min(...cs.map(c => c.salePrice));
  const head = cs.slice(0, 3).map(c => `${c.group ? c.group + ' ' : ''}${c.name} ${c.salePrice.toLocaleString()}원`).join(' · ');
  return `${cs.length}개 · 최저 ${min.toLocaleString()}원 — ${head}${cs.length > 3 ? ' …' : ''}`;
}

export default function AdminShops() {
  const [filter, setFilter] = useState<Status | ''>('PENDING');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [shops, setShops] = useState<AdminShop[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (filter) p.set('status', filter);
    if (query) p.set('q', query);
    return api.get(`/admin/shops?${p}`).then(r => setShops(r.data)).catch(() => setShops([]));
  }, [filter, query]);

  useEffect(() => { setShops(null); load(); }, [load]);

  async function run(id: string, fn: () => Promise<unknown>, done: string) {
    setBusy(id);
    try {
      await fn();
      toast.success(done);
      await load();
      return true;
    } catch (e) {
      toast.error(errMsg(e, '처리하지 못했어요'));
      return false;
    } finally {
      setBusy(null);
    }
  }

  const setStatus = (s: AdminShop, status: Exclude<Status, 'PENDING'>, why?: string) =>
    run(s.id, () => api.patch(`/admin/shops/${s.id}`, { status, reason: why }), status === 'APPROVED' ? '승인했어요' : status === 'REJECTED' ? '반려했어요' : '숨겼어요')
      .then(ok => { if (ok && status === 'REJECTED') { setRejectId(null); setReason(''); } });

  const btn = 'text-sm px-3 py-1.5 rounded-lg disabled:opacity-50';

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">샵 관리</h1>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        {FILTERS.map(s => (
          <button key={s.value} onClick={() => setFilter(s.value)}
            className={`px-3 py-1.5 rounded-lg text-sm ${filter === s.value ? 'bg-primary-500 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}>
            {s.label}
          </button>
        ))}
        <form className="ml-auto flex gap-2" onSubmit={e => { e.preventDefault(); setQuery(q.trim()); }}>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="샵 이름 검색"
            className="h-9 w-56 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-gray-400" />
          <button className="h-9 px-3 rounded-lg bg-gray-800 text-white text-sm">검색</button>
        </form>
      </div>

      <div className="space-y-3">
        {shops == null && <div className="card text-center text-gray-400 py-8">불러오는 중…</div>}
        {shops?.map(s => {
          const b = BADGE[s.status] ?? BADGE.PENDING;
          return (
            <div key={s.id} className="card">
              <div className="flex items-start gap-4">
                <img src={s.images[0] || '/shops/room-1.svg'} alt="" className="w-24 h-24 rounded-xl object-cover bg-gray-100 flex-shrink-0"
                  onError={e => { (e.currentTarget as HTMLImageElement).src = '/shops/room-1.svg'; }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold ${b.cls}`}>{b.label}</span>
                    {s.isPremium && <span className="px-2 py-0.5 rounded text-xs font-semibold bg-purple-50 text-purple-700">프리미엄</span>}
                    <span className="text-xs text-gray-400">등록 {new Date(s.createdAt).toLocaleDateString()}</span>
                    <span className="text-xs text-gray-400">· 예약 {s._count.reservations}건</span>
                    {s.jumpedAt && <span className="text-xs text-gray-400">· 맨 위로 {new Date(s.jumpedAt).toLocaleString()}</span>}
                  </div>
                  <h3 className="font-semibold">
                    <Link to={`/shops/${s.id}`} target="_blank" className="hover:underline">{s.name}</Link>
                    <span className="ml-2 text-sm font-normal text-gray-500">{s.region} {s.district} {s.area}</span>
                  </h3>
                  <p className="text-sm text-gray-500">{s.owner?.email ?? '사장님 정보 없음'} · {s.categories.join(', ')}</p>
                  <p className="text-sm text-gray-500 truncate">{courseSummary(s.courses)}</p>
                  {s.status === 'REJECTED' && s.rejectReason && <p className="text-sm text-red-500 mt-1">반려 사유: {s.rejectReason}</p>}

                  {rejectId === s.id && (
                    <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); setStatus(s, 'REJECTED', reason.trim()); }}>
                      <input autoFocus value={reason} maxLength={200} onChange={e => setReason(e.target.value)} placeholder="반려 사유 (사장님에게 알림으로 가요)"
                        className="flex-1 h-9 px-3 rounded-lg border border-gray-200 text-sm focus:outline-none focus:border-gray-400" />
                      <button disabled={busy === s.id} className={`${btn} bg-red-500 text-white hover:bg-red-600`}>반려하기</button>
                      <button type="button" onClick={() => setRejectId(null)} className={`${btn} border text-gray-600`}>닫기</button>
                    </form>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 flex-shrink-0 w-28">
                  {s.status !== 'APPROVED' && (
                    <button disabled={busy === s.id} onClick={() => setStatus(s, 'APPROVED')} className={`${btn} bg-green-500 text-white hover:bg-green-600`}>승인</button>
                  )}
                  {s.status !== 'REJECTED' && (
                    <button disabled={busy === s.id} onClick={() => { setRejectId(s.id); setReason(''); }} className={`${btn} bg-red-500 text-white hover:bg-red-600`}>반려</button>
                  )}
                  {s.status !== 'HIDDEN' && (
                    <button disabled={busy === s.id} onClick={() => setStatus(s, 'HIDDEN')} className={`${btn} border text-gray-600 hover:bg-gray-50`}>숨김</button>
                  )}
                  <button disabled={busy === s.id}
                    onClick={() => run(s.id, () => api.patch(`/admin/shops/${s.id}`, { isPremium: !s.isPremium }), s.isPremium ? '프리미엄을 껐어요' : '프리미엄을 켰어요')}
                    className={`${btn} border ${s.isPremium ? 'border-purple-300 text-purple-700 bg-purple-50' : 'text-gray-600 hover:bg-gray-50'}`}>
                    프리미엄 {s.isPremium ? 'ON' : 'OFF'}
                  </button>
                  <button disabled={busy === s.id} onClick={() => run(s.id, () => api.post(`/admin/shops/${s.id}/jump`), '맨 위로 올렸어요')}
                    className={`${btn} border text-gray-600 hover:bg-gray-50`}>맨 위로</button>
                </div>
              </div>
            </div>
          );
        })}
        {shops?.length === 0 && <div className="card text-center text-gray-400 py-8">샵이 없어요.</div>}
      </div>
    </AdminLayout>
  );
}
