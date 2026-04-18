import React, { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

interface User {
  id: string; phone: string; role: string; name?: string; isActive: boolean; createdAt: string;
  businessProfile?: { businessName: string };
  creditBalance?: { amount: number };
}

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [adjustUserId, setAdjustUserId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustNote, setAdjustNote] = useState('');

  useEffect(() => {
    api.get('/admin/users').then(r => setUsers(r.data));
  }, []);

  async function toggleActive(id: string) {
    const r = await api.patch(`/admin/users/${id}/toggle-active`);
    setUsers(us => us.map(u => u.id === id ? { ...u, isActive: r.data.isActive } : u));
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await api.post('/admin/credits/adjust', {
        userId: adjustUserId, amount: parseInt(adjustAmount), note: adjustNote,
      });
      alert(`조정 완료. 새 잔액: ${r.data.newBalance}`);
      setUsers(us => us.map(u => u.id === adjustUserId
        ? { ...u, creditBalance: { amount: r.data.newBalance } } : u));
      setAdjustUserId(''); setAdjustAmount(''); setAdjustNote('');
    } catch (e: any) {
      alert(e.response?.data?.error || '실패');
    }
  }

  const ROLE_MAP: Record<string, string> = { USER: '일반', BUSINESS: '사업자', ADMIN: '관리자' };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">회원 관리</h1>

      {/* Credit Adjust Form */}
      <div className="card mb-6">
        <h2 className="font-semibold mb-3">크레딧 수동 조정</h2>
        <form onSubmit={handleAdjust} className="flex flex-wrap gap-3">
          <select className="input w-48" value={adjustUserId} onChange={e => setAdjustUserId(e.target.value)} required>
            <option value="">회원 선택</option>
            {users.filter(u => u.role === 'BUSINESS').map(u => (
              <option key={u.id} value={u.id}>
                {u.businessProfile?.businessName || u.phone}
              </option>
            ))}
          </select>
          <input className="input w-32" type="number" placeholder="금액 (음수 가능)" value={adjustAmount}
            onChange={e => setAdjustAmount(e.target.value)} required />
          <input className="input flex-1 min-w-32" placeholder="메모" value={adjustNote}
            onChange={e => setAdjustNote(e.target.value)} />
          <button className="btn-primary">적용</button>
        </form>
      </div>

      {/* User List */}
      <div className="space-y-3">
        {users.map(u => (
          <div key={u.id} className="card flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{ROLE_MAP[u.role]}</span>
                {!u.isActive && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">비활성</span>}
              </div>
              <p className="font-medium">{u.businessProfile?.businessName || u.name || u.phone}</p>
              <p className="text-sm text-gray-500">{u.phone} · {new Date(u.createdAt).toLocaleDateString()}</p>
              {u.creditBalance && (
                <p className="text-sm text-primary-500 font-medium">크레딧: {u.creditBalance.amount}</p>
              )}
            </div>
            <button
              onClick={() => toggleActive(u.id)}
              className={`text-sm px-3 py-1.5 rounded-lg ${u.isActive ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}
            >
              {u.isActive ? '비활성화' : '활성화'}
            </button>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
