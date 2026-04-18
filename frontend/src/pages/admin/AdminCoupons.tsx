import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState({
    code: '', type: 'DISCOUNT_PERCENT', value: '', maxUses: '', expiresAt: '',
  });

  function load() {
    api.get('/admin/coupons').then(r => setCoupons(r.data)).catch(() => {});
  }

  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await api.post('/admin/coupons', {
        code: f.code.toUpperCase(),
        type: f.type,
        value: Number(f.value),
        maxUses: f.maxUses ? Number(f.maxUses) : null,
        expiresAt: f.expiresAt || null,
      });
      setF({ code: '', type: 'DISCOUNT_PERCENT', value: '', maxUses: '', expiresAt: '' });
      load();
    } catch (e: any) {
      setError(e.response?.data?.error || '추가 실패');
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('삭제하시겠습니까?')) return;
    await api.delete(`/admin/coupons/${id}`).catch(() => {});
    load();
  }

  const inp = 'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400';

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">쿠폰 관리</h1>

      {/* Add form */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6">
        <h2 className="font-semibold mb-4">쿠폰 생성</h2>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">쿠폰 코드 *</label>
              <input className={`${inp} w-full uppercase`} placeholder="예: WELCOME10" value={f.code} onChange={e => setF(p => ({ ...p, code: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">쿠폰 유형 *</label>
              <select className={`${inp} w-full`} value={f.type} onChange={e => setF(p => ({ ...p, type: e.target.value }))}>
                <option value="DISCOUNT_PERCENT">퍼센트 할인</option>
                <option value="CREDIT_REDUCE">크레딧 차감 감소</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {f.type === 'DISCOUNT_PERCENT' ? '할인율 (%)' : '차감 크레딧'} *
              </label>
              <input className={`${inp} w-full`} type="number" min={1} max={f.type === 'DISCOUNT_PERCENT' ? 100 : undefined} placeholder={f.type === 'DISCOUNT_PERCENT' ? '10' : '50'} value={f.value} onChange={e => setF(p => ({ ...p, value: e.target.value }))} required />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">최대 사용 횟수</label>
              <input className={`${inp} w-full`} type="number" min={1} placeholder="무제한" value={f.maxUses} onChange={e => setF(p => ({ ...p, maxUses: e.target.value }))} />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-600 mb-1">만료일</label>
              <input className={`${inp} w-full`} type="date" value={f.expiresAt} onChange={e => setF(p => ({ ...p, expiresAt: e.target.value }))} />
            </div>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button className="bg-rose-500 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-rose-600 transition" disabled={loading}>
            {loading ? '처리 중...' : '쿠폰 생성'}
          </button>
        </form>
      </div>

      {/* Coupon list */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">코드</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">유형</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">값</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">사용/최대</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">만료일</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">작업</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {coupons.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">쿠폰이 없습니다</td></tr>
            ) : coupons.map(c => (
              <tr key={c.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${c.type === 'DISCOUNT_PERCENT' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
                    {c.type === 'DISCOUNT_PERCENT' ? `${c.value}% 할인` : `${c.value} 크레딧 감소`}
                  </span>
                </td>
                <td className="px-4 py-3">{c.value}{c.type === 'DISCOUNT_PERCENT' ? '%' : ' CR'}</td>
                <td className="px-4 py-3">{c.usedCount ?? 0} / {c.maxUses ?? '∞'}</td>
                <td className="px-4 py-3 text-gray-500">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString() : '없음'}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(c.id)} className="text-xs text-red-500 hover:underline">삭제</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
