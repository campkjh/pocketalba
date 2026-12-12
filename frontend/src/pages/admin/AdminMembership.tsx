// 멤버십 신청 처리: 접수 → 상담 중 → 승인(로그인 회원이면 등급 부여)/반려
import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

interface App {
  id: string; tier: string; name: string; phone: string; company: string | null; memo: string | null;
  status: string; adminNote: string | null; createdAt: string;
  user: { id: string; nickname: string | null; email: string; membershipTier: string | null } | null;
}
const ST: Record<string, [string, string]> = {
  PENDING: ['접수', 'bg-yellow-100 text-yellow-700'], CONTACTED: ['상담 중', 'bg-blue-100 text-blue-700'],
  APPROVED: ['승인', 'bg-green-100 text-green-700'], REJECTED: ['반려', 'bg-red-100 text-red-700'],
};

export default function AdminMembership() {
  const [rows, setRows] = useState<App[]>([]);
  const [filter, setFilter] = useState('');
  const load = () => api.get(`/membership/admin${filter ? `?status=${filter}` : ''}`).then(r => setRows(r.data));
  useEffect(() => { load(); }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  async function set(a: App, status: string) {
    let months: number | undefined;
    if (status === 'APPROVED' && a.user && a.tier !== 'TRIAL') {
      const v = prompt('멤버십 기간(개월, 1~24)', '12');
      if (v == null) return;
      months = parseInt(v, 10) || 12;
    }
    const adminNote = prompt('메모 (선택)', a.adminNote ?? '') ?? undefined;
    await api.patch(`/membership/admin/${a.id}`, { status, adminNote, months });
    load();
  }

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-4">멤버십 신청</h1>
      <div className="flex gap-2 mb-4">
        {['', 'PENDING', 'CONTACTED', 'APPROVED', 'REJECTED'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded-lg text-sm border ${filter === s ? 'bg-gray-900 text-white' : 'bg-white'}`}>{s ? ST[s][0] : '전체'}</button>
        ))}
      </div>
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500"><tr>{['신청일', '상품', '성함', '연락처', '회사', '요청', '회원', '상태', ''].map(h => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map(a => (
              <tr key={a.id} className="border-t align-top">
                <td className="px-3 py-2 whitespace-nowrap">{new Date(a.createdAt).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                <td className="px-3 py-2 font-semibold">{a.tier === 'TRIAL' ? '체험' : a.tier}</td>
                <td className="px-3 py-2">{a.name}</td>
                <td className="px-3 py-2"><a href={`tel:${a.phone}`} className="text-blue-600">{a.phone}</a></td>
                <td className="px-3 py-2">{a.company ?? '-'}</td>
                <td className="px-3 py-2 max-w-[240px] whitespace-pre-line text-gray-600">{a.memo ?? '-'}{a.adminNote && <p className="mt-1 text-xs text-gray-400">메모: {a.adminNote}</p>}</td>
                <td className="px-3 py-2">{a.user ? `${a.user.nickname ?? a.user.email.split('@')[0]}${a.user.membershipTier ? ` (${a.user.membershipTier})` : ''}` : '비회원'}</td>
                <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded text-xs ${ST[a.status]?.[1]}`}>{ST[a.status]?.[0] ?? a.status}</span></td>
                <td className="px-3 py-2 whitespace-nowrap space-x-1">
                  {a.status !== 'CONTACTED' && a.status !== 'APPROVED' && <button onClick={() => set(a, 'CONTACTED')} className="px-2 py-1 rounded border text-xs">상담 중</button>}
                  {a.status !== 'APPROVED' && <button onClick={() => set(a, 'APPROVED')} className="px-2 py-1 rounded bg-green-600 text-white text-xs">승인</button>}
                  {a.status !== 'REJECTED' && a.status !== 'APPROVED' && <button onClick={() => set(a, 'REJECTED')} className="px-2 py-1 rounded bg-red-500 text-white text-xs">반려</button>}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={9} className="px-3 py-10 text-center text-gray-400">신청이 없어요</td></tr>}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
