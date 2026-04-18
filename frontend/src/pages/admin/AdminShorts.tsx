import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

interface Short {
  id: string; title: string; description?: string; linkUrl: string;
  videoUrl: string; status: string; likes: number; views: number;
  rejectionReason?: string; createdAt: string;
  user: { email: string; businessProfile?: { businessName: string } };
}

const STATUS_CLS: Record<string, string> = {
  PENDING: 'badge badge-yellow',
  APPROVED: 'badge badge-green',
  REJECTED: 'badge badge-red',
};
const STATUS_KOR: Record<string, string> = { PENDING: '검토중', APPROVED: '승인됨', REJECTED: '반려됨' };

export default function AdminShorts() {
  const [shorts, setShorts] = useState<Short[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  function load() {
    api.get('/admin/shorts').then(r => setShorts(r.data));
  }

  useEffect(() => { load(); }, []);

  async function approve(id: string) {
    await api.patch(`/admin/shorts/${id}/approve`);
    setShorts(ss => ss.map(s => s.id === id ? { ...s, status: 'APPROVED' } : s));
  }

  async function reject(id: string) {
    const reason = prompt('반려 사유:');
    if (reason === null) return;
    await api.patch(`/admin/shorts/${id}/reject`, { reason });
    setShorts(ss => ss.map(s => s.id === id ? { ...s, status: 'REJECTED', rejectionReason: reason } : s));
  }

  async function deleteShort(id: string) {
    if (!confirm('삭제하시겠습니까?')) return;
    await api.delete(`/admin/shorts/${id}`);
    setShorts(ss => ss.filter(s => s.id !== id));
  }

  const filtered = filter === 'ALL' ? shorts : shorts.filter(s => s.status === filter);
  const counts = {
    ALL: shorts.length,
    PENDING: shorts.filter(s => s.status === 'PENDING').length,
    APPROVED: shorts.filter(s => s.status === 'APPROVED').length,
    REJECTED: shorts.filter(s => s.status === 'REJECTED').length,
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#111111]">꿀템공유 관리</h1>
        <p className="text-sm text-[#6B7280]">총 {shorts.length}개</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-5">
        {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === f ? 'bg-primary-500 text-white' : 'bg-white border border-gray-200 text-[#6B7280] hover:border-primary-300'
            }`}
          >
            {f === 'ALL' ? '전체' : STATUS_KOR[f]}
            <span className={`ml-1.5 text-xs ${filter === f ? 'text-primary-200' : 'text-[#9CA3AF]'}`}>{counts[f]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-16 text-[#6B7280]">
          <p className="text-4xl mb-3">🎬</p>
          <p className="font-medium">해당하는 꿀템이 없습니다</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(s => (
            <div key={s.id} className="bg-white rounded-2xl border border-gray-100 shadow-card overflow-hidden">
              <div className="flex gap-4 p-4">
                {/* Video thumbnail */}
                <div className="flex-shrink-0 w-24 bg-gray-100 rounded-xl overflow-hidden" style={{ aspectRatio: '9/16' }}>
                  <video
                    src={s.videoUrl}
                    className="w-full h-full object-cover"
                    muted
                    preload="metadata"
                  />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="font-bold text-[#111111] text-sm line-clamp-1">{s.title}</p>
                      <p className="text-xs text-[#9CA3AF] mt-0.5">
                        {s.user.businessProfile?.businessName || s.user.email}
                      </p>
                    </div>
                    <span className={STATUS_CLS[s.status]}>{STATUS_KOR[s.status]}</span>
                  </div>

                  {s.description && (
                    <p className="text-xs text-[#6B7280] line-clamp-2 mb-2">{s.description}</p>
                  )}

                  <div className="flex items-center gap-3 text-xs text-[#9CA3AF] mb-3">
                    <span>❤️ {s.likes}</span>
                    <span>👁️ {s.views}</span>
                    <span>{new Date(s.createdAt).toLocaleDateString()}</span>
                  </div>

                  {s.rejectionReason && (
                    <p className="text-xs text-red-500 mb-2">반려 사유: {s.rejectionReason}</p>
                  )}

                  <div className="flex gap-2">
                    {s.status === 'PENDING' && (
                      <>
                        <button onClick={() => approve(s.id)} className="text-xs px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 font-semibold transition-colors">승인</button>
                        <button onClick={() => reject(s.id)} className="text-xs px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600 font-semibold transition-colors">반려</button>
                      </>
                    )}
                    {s.status === 'APPROVED' && (
                      <button onClick={() => reject(s.id)} className="text-xs px-3 py-1.5 bg-orange-500 text-white rounded-lg hover:bg-orange-600 font-semibold transition-colors">반려 처리</button>
                    )}
                    <a
                      href={s.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs px-3 py-1.5 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 font-semibold transition-colors"
                    >
                      링크 확인
                    </a>
                    <button onClick={() => deleteShort(s.id)} className="text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors">삭제</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
