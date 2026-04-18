import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';

interface Banner {
  id: string; position: string; status: string; imageUrl: string;
  creditCost: number; createdAt: string; title?: string; subtitle?: string;
}

const POSITION_LABELS: Record<string, string> = {
  TOP: '상단 배너',
  SIDE: '사이드 배너',
  HERO_SLIDE: '히어로 슬라이드',
};

const STATUS_MAP: Record<string, string> = { PENDING: '검토중', APPROVED: '승인됨', REJECTED: '반려됨' };
const STATUS_CLS: Record<string, string> = {
  PENDING: 'badge badge-yellow',
  APPROVED: 'badge badge-green',
  REJECTED: 'badge badge-red',
};

export default function BannerManage() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [balance, setBalance] = useState(0);
  const [costs, setCosts] = useState({ TOP: 50, SIDE: 30, HERO_SLIDE: 200 });
  const [position, setPosition] = useState('TOP');
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/banners/my').then(r => setBanners(r.data));
    api.get('/credits/balance').then(r => setBalance(r.data.balance));
    Promise.all([
      api.get('/admin/config').catch(() => ({ data: [] })),
    ]).then(([cfg]) => {
      const map: Record<string, number> = {};
      (cfg.data as { key: string; value: string }[]).forEach(c => {
        if (c.key === 'banner_top_credit_cost') map.TOP = parseInt(c.value);
        if (c.key === 'banner_side_credit_cost') map.SIDE = parseInt(c.value);
        if (c.key === 'banner_hero_slide_credit_cost') map.HERO_SLIDE = parseInt(c.value);
      });
      setCosts(prev => ({ ...prev, ...map }));
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!image) { setError('이미지를 선택하세요'); return; }
    if (position === 'HERO_SLIDE' && (!title || !subtitle)) {
      setError('히어로 슬라이드는 타이틀과 서브타이틀이 필요합니다'); return;
    }
    setLoading(true);
    setError('');
    const fd = new FormData();
    fd.append('position', position);
    fd.append('image', image);
    if (linkUrl) fd.append('linkUrl', linkUrl);
    if (position === 'HERO_SLIDE') {
      fd.append('title', title);
      fd.append('subtitle', subtitle);
    }
    try {
      await api.post('/banners', fd);
      alert('배너 등록 요청이 접수되었습니다. 관리자 승인 후 게재됩니다.');
      navigate('/business/dashboard');
    } catch (e: any) {
      setError(e.response?.data?.error || '등록 실패');
    } finally {
      setLoading(false);
    }
  }

  const currentCost = costs[position as keyof typeof costs] ?? 0;
  const canAfford = balance >= currentCost;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">배너 광고 관리</h1>
        <p className="text-sm text-[#6B7280] mt-1">배너를 등록하면 관리자 검토 후 게재됩니다</p>
      </div>

      {/* Balance */}
      <div className="card flex items-center justify-between">
        <div>
          <p className="text-sm text-[#6B7280]">보유 크레딧</p>
          <p className="text-2xl font-bold text-primary-500">{balance.toLocaleString()} 크레딧</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-[#9CA3AF]">선택한 배너 비용</p>
          <p className={`text-lg font-bold ${canAfford ? 'text-[#111111]' : 'text-red-500'}`}>
            {currentCost.toLocaleString()} 크레딧
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="card">
        <h2 className="text-lg font-bold text-[#111111] mb-4">새 배너 등록</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Position */}
          <div>
            <label className="label">배너 위치 *</label>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {['TOP', 'SIDE', 'HERO_SLIDE'].map(pos => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosition(pos)}
                  className={`p-3 rounded-xl border-2 text-sm font-medium transition-all text-center ${
                    position === pos
                      ? 'border-primary-500 bg-primary-50 text-primary-600'
                      : 'border-gray-200 text-[#6B7280] hover:border-gray-300'
                  }`}
                >
                  <p>{POSITION_LABELS[pos]}</p>
                  <p className={`text-xs mt-0.5 ${position === pos ? 'text-primary-400' : 'text-[#9CA3AF]'}`}>
                    {costs[pos as keyof typeof costs].toLocaleString()} 크레딧
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Hero slide fields */}
          {position === 'HERO_SLIDE' && (
            <div className="space-y-3 p-4 bg-primary-50 rounded-xl border border-primary-100">
              <p className="text-xs font-semibold text-primary-600 uppercase tracking-wide">슬라이드 배너 전용</p>
              <div>
                <label className="label">타이틀 *</label>
                <input
                  className="input"
                  placeholder="예: 지금 바로 지원하세요!"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  maxLength={30}
                />
                <p className="text-xs text-[#9CA3AF] mt-1">{title.length}/30</p>
              </div>
              <div>
                <label className="label">서브타이틀 *</label>
                <input
                  className="input"
                  placeholder="예: 최고의 조건으로 모십니다"
                  value={subtitle}
                  onChange={e => setSubtitle(e.target.value)}
                  maxLength={50}
                />
                <p className="text-xs text-[#9CA3AF] mt-1">{subtitle.length}/50</p>
              </div>
            </div>
          )}

          {/* Image */}
          <div>
            <label className="label">배너 이미지 *</label>
            <input
              type="file"
              accept="image/*"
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
            {position === 'TOP' && (
              <p className="text-xs text-[#9CA3AF] mt-1">권장 비율: 240 × 116</p>
            )}
          </div>

          {/* Link URL */}
          <div>
            <label className="label">링크 URL (선택)</label>
            <input className="input" type="url" placeholder="https://..." value={linkUrl} onChange={e => setLinkUrl(e.target.value)} />
          </div>

          {!canAfford && (
            <div className="p-3 bg-red-50 rounded-xl border border-red-100">
              <p className="text-sm text-red-600 font-medium">크레딧이 부족합니다</p>
              <p className="text-xs text-red-400 mt-0.5">충전 후 이용해주세요</p>
            </div>
          )}

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button className="btn-primary w-full" disabled={loading || !canAfford}>
            {loading ? '처리 중...' : `배너 등록 (${currentCost.toLocaleString()} 크레딧 차감)`}
          </button>
        </form>
      </div>

      {/* My banners */}
      {banners.length > 0 && (
        <div className="card">
          <h2 className="text-lg font-bold text-[#111111] mb-4">내 배너 목록</h2>
          <div className="space-y-3">
            {banners.map(b => (
              <div key={b.id} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50">
                <img src={b.imageUrl} alt="" className="w-24 h-12 object-cover rounded-lg flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-[#111111]">{POSITION_LABELS[b.position] || b.position}</p>
                  {b.title && <p className="text-xs text-[#6B7280] truncate">"{b.title}"</p>}
                  <p className="text-xs text-[#9CA3AF]">{b.creditCost.toLocaleString()} 크레딧 · {new Date(b.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={STATUS_CLS[b.status] || 'badge badge-gray'}>{STATUS_MAP[b.status] || b.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
