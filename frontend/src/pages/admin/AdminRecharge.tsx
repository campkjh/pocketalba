import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

interface RechargeRequest {
  id: string; amount: number; status: string;
  bankName?: string; bankAccount?: string; depositorName?: string;
  note?: string; adminNote?: string; createdAt: string;
  user: { email: string; businessProfile?: { businessName: string } };
}

export default function AdminRecharge() {
  const [requests, setRequests] = useState<RechargeRequest[]>([]);

  useEffect(() => {
    api.get('/admin/recharge-requests').then(r => setRequests(r.data));
  }, []);

  async function approve(id: string) {
    const note = prompt('관리자 메모 (선택):') ?? '';
    await api.patch(`/admin/recharge-requests/${id}/approve`, { note });
    setRequests(rs => rs.map(r => r.id === id ? { ...r, status: 'APPROVED' } : r));
  }

  async function reject(id: string) {
    const note = prompt('반려 사유:') ?? '';
    await api.patch(`/admin/recharge-requests/${id}/reject`, { note });
    setRequests(rs => rs.map(r => r.id === id ? { ...r, status: 'REJECTED' } : r));
  }

  const STATUS_CLS: Record<string, string> = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    APPROVED: 'bg-green-100 text-green-700',
    REJECTED: 'bg-red-100 text-red-700',
  };
  const STATUS_KOR: Record<string, string> = { PENDING: '대기중', APPROVED: '승인됨', REJECTED: '반려됨' };

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">충전 요청 관리</h1>
      <div className="space-y-3">
        {requests.map(r => (
          <div key={r.id} className="card flex items-center gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_CLS[r.status]}`}>
                  {STATUS_KOR[r.status]}
                </span>
              </div>
              <p className="font-semibold">{r.user.businessProfile?.businessName || r.user.email}</p>
              <p className="text-primary-500 font-bold">{r.amount.toLocaleString()} 크레딧</p>
              {r.bankName && (
                <div className="mt-1 text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2 space-y-0.5">
                  <p>🏦 {r.bankName}</p>
                  <p>📋 계좌: {r.bankAccount}</p>
                  <p>✍️ 입금자: {r.depositorName}</p>
                </div>
              )}
              {r.adminNote && <p className="text-xs text-gray-500 mt-1">메모: {r.adminNote}</p>}
              <p className="text-xs text-gray-400 mt-1">{new Date(r.createdAt).toLocaleString()}</p>
            </div>
            {r.status === 'PENDING' && (
              <div className="flex gap-2">
                <button onClick={() => approve(r.id)} className="text-sm px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600">승인</button>
                <button onClick={() => reject(r.id)} className="text-sm px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600">반려</button>
              </div>
            )}
          </div>
        ))}
        {requests.length === 0 && <div className="card text-center text-gray-400 py-8">충전 요청이 없습니다.</div>}
      </div>
    </AdminLayout>
  );
}
