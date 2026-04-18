import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api';

export default function ShortsUpload() {
  const navigate = useNavigate();
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [durationError, setDurationError] = useState('');

  function handleVideoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Size check (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError('영상 파일은 10MB 이하만 업로드 가능합니다');
      return;
    }

    const url = URL.createObjectURL(file);
    const vid = document.createElement('video');
    vid.src = url;
    vid.onloadedmetadata = () => {
      if (vid.duration > 60) {
        setDurationError('영상은 60초 이하만 업로드 가능합니다');
        URL.revokeObjectURL(url);
        return;
      }
      setDurationError('');
      setVideo(file);
      setVideoPreview(url);
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!video) { setError('영상을 선택하세요'); return; }
    if (durationError) { setError(durationError); return; }
    if (!title.trim()) { setError('제목을 입력하세요'); return; }
    if (!linkUrl.trim()) { setError('링크 URL을 입력하세요'); return; }

    setLoading(true); setError('');

    const fd = new FormData();
    fd.append('video', video);
    fd.append('title', title.trim());
    fd.append('description', description.trim());
    fd.append('linkUrl', linkUrl.trim());

    try {
      await api.post('/shorts', fd);
      alert('꿀템이 등록되었습니다. 관리자 승인 후 게재됩니다.');
      navigate('/shorts');
    } catch (e: any) {
      setError(e.response?.data?.error || '등록 실패');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#111111]">꿀템공유 등록</h1>
        <p className="text-sm text-[#6B7280] mt-1">영상 광고를 등록하면 관리자 승인 후 꿀템피드에 게재됩니다</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Video upload */}
        <div
          className={`card border-2 border-dashed cursor-pointer transition-colors ${
            videoPreview ? 'border-primary-300 p-0 overflow-hidden' : 'border-gray-200 hover:border-primary-300'
          }`}
          onClick={() => !videoPreview && videoInputRef.current?.click()}
        >
          {videoPreview ? (
            <div className="relative" style={{ aspectRatio: '9/16', maxHeight: 400 }}>
              <video
                src={videoPreview}
                className="w-full h-full object-cover"
                controls
              />
              <button
                type="button"
                onClick={e => { e.stopPropagation(); setVideo(null); setVideoPreview(''); }}
                className="absolute top-2 right-2 w-7 h-7 bg-black/60 text-white rounded-full flex items-center justify-center text-sm hover:bg-black/80 transition"
              >
                ×
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-[#9CA3AF]">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-3">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.069A1 1 0 0121 8.845v6.31a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#374151] mb-1">영상 파일 업로드</p>
              <p className="text-xs">MP4, WebM, MOV · 최대 10MB · 최대 60초</p>
              <p className="text-xs text-primary-500 font-medium mt-2">권장 비율: 9:16 (세로)</p>
            </div>
          )}
        </div>
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mov"
          className="hidden"
          onChange={handleVideoChange}
        />

        {durationError && (
          <div className="p-3 bg-red-50 rounded-xl border border-red-100">
            <p className="text-sm text-red-600">{durationError}</p>
          </div>
        )}

        {/* Fields */}
        <div>
          <label className="label">제목 * <span className="text-[#9CA3AF] font-normal">{title.length}/50</span></label>
          <input
            className="input"
            placeholder="예: 지금 모집 중! 💰 최고 조건 보장"
            value={title}
            onChange={e => setTitle(e.target.value.slice(0, 50))}
            required
          />
        </div>

        <div>
          <label className="label">설명 (선택) <span className="text-[#9CA3AF] font-normal">{description.length}/100</span></label>
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="업소 소개, 조건 등을 간단히 적어주세요"
            value={description}
            onChange={e => setDescription(e.target.value.slice(0, 100))}
          />
        </div>

        <div>
          <label className="label">바로가기 링크 *</label>
          <input
            className="input"
            type="url"
            placeholder="https://..."
            value={linkUrl}
            onChange={e => setLinkUrl(e.target.value)}
            required
          />
          <p className="text-xs text-[#9CA3AF] mt-1">영상 하단 "바로가기" 버튼에 연결됩니다</p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 rounded-xl border border-red-100">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="pt-2 space-y-2">
          <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                업로드 중...
              </span>
            ) : '꿀템 등록 신청'}
          </button>
          <p className="text-xs text-center text-[#9CA3AF]">관리자 승인 후 꿀템피드에 게재됩니다</p>
        </div>
      </form>
    </div>
  );
}
