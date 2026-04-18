import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

interface Banner {
  id: string; position: string; status: string; imageUrl: string;
  linkUrl?: string; creditCost: number; createdAt: string;
  title?: string; subtitle?: string;
  user: { email: string; businessProfile?: { businessName: string } };
}

const STATUS_CLS: Record<string, string> = {
  PENDING: 'badge badge-yellow',
  APPROVED: 'badge badge-green',
  REJECTED: 'badge badge-red',
};
const STATUS_KOR: Record<string, string> = { PENDING: '검토중', APPROVED: '승인됨', REJECTED: '반려됨' };

export default function AdminBanners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [position, setPosition] = useState('TOP');
  const [linkUrl, setLinkUrl] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  function load() {
    api.get('/admin/banners').then(r => setBanners(r.data));
  }

  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!image) { setError('이미지를 선택하세요'); return; }
    if (position === 'HERO_SLIDE' && (!title || !subtitle)) {
      setError('슬라이드 배너는 타이틀과 서브타이틀이 필요합니다'); return;
    }
    setLoading(true); setError('');
    const fd = new FormData();
    fd.append('image', image);
    fd.append('position', position);
    if (linkUrl) fd.append('linkUrl', linkUrl);
    if (position === 'HERO_SLIDE') {
      fd.append('title', title);
      fd.append('subtitle', subtitle);
    }
    try {
      await api.post('/admin/banners', fd);
      setImage(null); setPreview(''); setLinkUrl(''); setTitle(''); setSubtitle(''); setShowForm(false);
      load();
    } catch (e: any) {
      setError(e.response?.data?.error || '등록 실패');
    } finally { setLoading(false); }
  }

  async function approve(id: string) {
    await api.patch(`/admin/banners/${id}/approve`);
    setBanners(bs => bs.map(b => b.id === id ? { ...b, status: 'APPROVED' } : b));
  }

  async function reject(id: string) {
    const reason = prompt('반려 사유:');
    if (reason === null) return;
    await api.patch(`/admin/banners/${id}/reject`, { reason });
    setBanners(bs => bs.map(b => b.id === id ? { ...b, status: 'REJECTED' } : b));
  }

  async function deleteBanner(id: string) {
    if (!confirm('삭제하시겠습니까?')) return;
    await api.delete(`/admin/banners/${id}`);
    setBanners(bs => bs.filter(b => b.id !== id));
  }

  const topSideBanners = banners.filter(b => b.position !== 'HERO_SLIDE');
  const heroSlideBanners = banners.filter(b => b.position === 'HERO_SLIDE');

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[#111111]">배너 관리</h1>
        <button onClick={() => setShowForm(p => !p)} className="btn-primary">
          {showForm ? '취소' : '+ 배너 직접 등록'}
        </button>
      </div>

      {/* Admin add form */}
      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-6">
          <h2 className="font-bold text-[#111111] mb-4">
            관리자 배너 등록
            <span className="text-xs text-[#6B7280] font-normal ml-2">(크레딧 차감 없음 · 즉시 승인)</span>
          </h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">위치 *</label>
                <select className="input" value={position} onChange={e => setPosition(e.target.value)}>
                  <option value="TOP">상단 배너</option>
                  <option value="SIDE">사이드 배너</option>
                  <option value="HERO_SLIDE">히어로 슬라이드</option>
                </select>
              </div>
              <div>
                <label className="label">링크 URL (선택)</label>
                <input className="input" type="url" placeholder="https://..." value={linkUrl} onChange={e => setLinkUrl(e.target.value)} />
              </div>
            </div>

            {position === 'HERO_SLIDE' && (
              <div className="grid grid-cols-2 gap-4 p-4 bg-primary-50 rounded-xl border border-primary-100">
                <div>
                  <label className="label">타이틀 *</label>
                  <input className="input" placeholder="예: 프리미엄 업소" value={title} onChange={e => setTitle(e.target.value)} maxLength={30} />
                </div>
                <div>
                  <label className="label">서브타이틀 *</label>
                  <input className="input" placeholder="예: 최고의 조건으로 모십니다" value={subtitle} onChange={e => setSubtitle(e.target.value)} maxLength={50} />
                </div>
              </div>
            )}

            <div>
              <label className="label">이미지 *</label>
              <input
                type="file" accept="image/*"
                className="block text-sm text-[#6B7280] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-600 hover:file:bg-primary-100 cursor-pointer"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) { setImage(f); setPreview(URL.createObjectURL(f)); }
                }}
                required
              />
              {preview && (
                <img src={preview} alt="미리보기" className="mt-3 w-full max-h-40 object-cover rounded-xl border border-gray-100" />
              )}
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? '등록 중...' : '배너 등록'}
            </button>
          </form>
        </div>
      )}

      {/* TOP / SIDE Banner grid — 4열 × 3행, 240:116 비율 */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold text-[#111111]">
            상단 / 사이드 배너 <span className="text-[#6B7280] font-normal">{topSideBanners.length} / 12</span>
          </p>
          <p className="text-xs text-[#9CA3AF]">최대 12개 (4열 × 3행) · 비율 240×116</p>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {topSideBanners.slice(0, 12).map(b => (
            <div key={b.id} className="relative group rounded-xl overflow-hidden border border-gray-100" style={{ aspectRatio: '240/116' }}>
              <img src={b.imageUrl} alt="" className="w-full h-full object-cover" />

              {b.status !== 'APPROVED' && (
                <div className={`absolute inset-0 flex items-center justify-center ${b.status === 'PENDING' ? 'bg-black/40' : 'bg-black/60'}`}>
                  <span className={STATUS_CLS[b.status]}>{STATUS_KOR[b.status]}</span>
                </div>
              )}

              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-2">
                <div className="flex items-center gap-1 flex-wrap justify-center">
                  <span className="badge badge-blue text-[10px]">{b.position === 'TOP' ? '상단' : '사이드'}</span>
                  {b.creditCost === 0 && <span className="badge badge-gray text-[10px]">관리자</span>}
                </div>
                <p className="text-white text-[11px] font-medium truncate w-full text-center">
                  {b.user.businessProfile?.businessName || b.user.email}
                </p>
                <div className="flex gap-1 mt-0.5">
                  {b.status === 'PENDING' && (
                    <>
                      <button onClick={() => approve(b.id)} className="text-[11px] px-2 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 font-semibold">승인</button>
                      <button onClick={() => reject(b.id)} className="text-[11px] px-2 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 font-semibold">반려</button>
                    </>
                  )}
                  <button onClick={() => deleteBanner(b.id)} className="text-[11px] px-2 py-1 bg-white/20 text-white rounded-lg hover:bg-white/30">삭제</button>
                </div>
              </div>
            </div>
          ))}

          {Array.from({ length: Math.max(0, 12 - topSideBanners.length) }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center text-gray-300 text-xs"
              style={{ aspectRatio: '240/116' }}
            >
              {topSideBanners.length + i + 1}
            </div>
          ))}
        </div>

        {topSideBanners.length > 12 && (
          <p className="text-xs text-amber-600 mt-3">⚠ 12개 초과 등록됨. 초과분({topSideBanners.length - 12}개)은 화면에 표시되지 않습니다.</p>
        )}
      </div>

      {/* HERO_SLIDE banners */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-semibold text-[#111111]">
            히어로 슬라이드 <span className="text-[#6B7280] font-normal">{heroSlideBanners.length}개</span>
          </p>
          <p className="text-xs text-[#9CA3AF]">홈 히어로 섹션 우측에 자동 슬라이드</p>
        </div>

        {heroSlideBanners.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 flex items-center justify-center py-12 text-[#9CA3AF] text-sm">
            등록된 히어로 슬라이드가 없습니다
          </div>
        ) : (
          <div className="space-y-3">
            {heroSlideBanners.map(b => (
              <div key={b.id} className="flex gap-4 p-3 rounded-xl bg-gray-50 items-center group">
                <img src={b.imageUrl} alt="" className="w-32 h-16 object-cover rounded-lg flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-[#111111] truncate">"{b.title}"</p>
                  <p className="text-xs text-[#6B7280] truncate">{b.subtitle}</p>
                  <p className="text-xs text-[#9CA3AF] mt-1">
                    {b.user.businessProfile?.businessName || b.user.email}
                    {b.creditCost === 0 && ' · 관리자 등록'}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2 flex-shrink-0">
                  <span className={STATUS_CLS[b.status]}>{STATUS_KOR[b.status]}</span>
                  <div className="flex gap-1">
                    {b.status === 'PENDING' && (
                      <>
                        <button onClick={() => approve(b.id)} className="text-xs px-2 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 font-semibold">승인</button>
                        <button onClick={() => reject(b.id)} className="text-xs px-2 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 font-semibold">반려</button>
                      </>
                    )}
                    <button onClick={() => deleteBanner(b.id)} className="text-xs px-2 py-1 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300">삭제</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
