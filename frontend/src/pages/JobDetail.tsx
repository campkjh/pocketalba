import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

const IND: Record<string, string> = { ROOM_SALON: '룸살롱', KARAOKE: '노래방', MASSAGE: '마사지', OTHER: '기타' };
const SAL: Record<string, string> = { NEGOTIABLE: '협의', HOURLY: '시급', MONTHLY: '월급', SHORT_TERM: '단기' };
const EMP: Record<string, string> = { EMPLOYMENT: '정규직', DISPATCH: '파견', CONTRACT: '계약직', DELEGATION: '위임' };

function copyToClipboard(text: string, label: string) {
  navigator.clipboard.writeText(text).then(() => alert(`${label} 복사됨`));
}

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [applied, setApplied] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    api.get(`/jobs/${id}`).then(r => setJob(r.data));
  }, [id]);

  async function handleApply() {
    if (!user) { navigate('/login'); return; }
    setApplying(true);
    try {
      await api.post(`/jobs/${id}/apply`, { message });
      setApplied(true);
    } catch (e: any) { alert(e.response?.data?.error || '오류 발생'); }
    finally { setApplying(false); }
  }

  if (!job) return (
    <div className="max-w-2xl mx-auto space-y-4 animate-pulse">
      <div className="skeleton w-full h-64 rounded-2xl" />
      <div className="skeleton h-8 w-3/4 rounded" />
      <div className="skeleton h-4 w-1/2 rounded" />
    </div>
  );

  const bp = job.businessProfile;

  return (
    <div className="max-w-2xl mx-auto pb-28 md:pb-0">
      {/* Hero image */}
      {job.mainImage ? (
        <div className="relative mb-6 rounded-2xl overflow-hidden">
          <img src={job.mainImage} alt={job.title} className="w-full h-64 md:h-80 object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          {job.jumpedAt && (
            <span className="absolute top-4 left-4 badge-top text-xs font-bold px-3 py-1">⚡ TOP</span>
          )}
        </div>
      ) : (
        <div className="w-full h-40 bg-gradient-to-br from-primary-50 to-primary-100 rounded-2xl mb-6 flex items-center justify-center">
          <span className="text-4xl">{IND[job.industry] === '룸살롱' ? '🥂' : IND[job.industry] === '노래방' ? '🎤' : '💼'}</span>
        </div>
      )}

      {/* Main card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-4"
      >
        {/* Header */}
        <div className="mb-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="badge-blue">{IND[job.industry]}</span>
            <span className="badge badge-gray">
              {SAL[job.salaryType]}
              {job.salaryMin && ` ${job.salaryMin.toLocaleString()}원`}
              {job.salaryMin && job.salaryMax && ' ~'}
              {job.salaryMax && !job.salaryMin && ` ~${job.salaryMax.toLocaleString()}원`}
              {job.salaryMin && job.salaryMax && ` ${job.salaryMax.toLocaleString()}원`}
            </span>
          </div>
          <h1 className="text-xl font-bold text-[#111111] mb-1 leading-snug">{job.title}</h1>
          <p className="text-primary-500 font-semibold">{bp?.businessName}</p>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {[
            { icon: '💼', label: '고용형태', value: EMP[job.employmentType] },
            { icon: '📍', label: '지역', value: `${job.regionCity} ${job.regionDetail || ''}` },
            bp?.contactNumber && { icon: '📞', label: '연락처', value: bp.contactNumber },
            bp?.businessAddress && { icon: '🏢', label: '주소', value: bp.businessAddress },
          ].filter(Boolean).map((item: any) => (
            <div key={item.label} className="bg-surface rounded-xl p-3">
              <p className="text-xs text-[#9CA3AF] mb-0.5">{item.icon} {item.label}</p>
              <p className="text-sm font-medium text-[#111111] truncate">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Keywords */}
        {job.keywords?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {job.keywords.map((k: any) => (
              <span key={k.id} className="text-xs bg-primary-50 text-primary-600 px-2.5 py-1 rounded-full font-medium">{k.keyword.name}</span>
            ))}
          </div>
        )}
        {job.benefits?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {job.benefits.map((b: any) => (
              <span key={b.id} className="text-xs bg-green-50 text-green-700 px-2.5 py-1 rounded-full font-medium">✓ {b.keyword.name}</span>
            ))}
          </div>
        )}

        {/* Description */}
        <div className="prose prose-sm max-w-none text-[#374151] mb-5 leading-relaxed" dangerouslySetInnerHTML={{ __html: job.description }} />

        {/* Company images */}
        {job.companyImages?.length > 0 && (
          <div className="space-y-3 mb-5">
            {job.companyImages.map((img: any) => (
              <img key={img.id} src={img.url} alt="" className="rounded-xl w-full h-auto" />
            ))}
          </div>
        )}

        {/* Auto footer */}
        {(bp?.businessName || bp?.businessAddress) && (
          <div className="border-t border-gray-100 pt-4 space-y-1 mb-5">
            {bp.businessName && <p className="text-xs text-[#6B7280]">업체명: {bp.businessName}</p>}
            {bp.businessAddress && <p className="text-xs text-[#6B7280]">주소: {bp.businessAddress}</p>}
          </div>
        )}

        {/* SNS Copy Buttons */}
        <div className="flex flex-wrap gap-2 mb-5">
          {bp?.kakaoId && (
            <button onClick={() => copyToClipboard(bp.kakaoId, 'KakaoTalk ID')}
              className="flex items-center gap-1.5 bg-[#FEE500] text-[#3A1D1D] px-3 py-2 rounded-xl text-xs font-semibold hover:opacity-90 active:scale-95 transition-all">
              💬 카카오톡 복사
            </button>
          )}
          {bp?.lineId && (
            <button onClick={() => copyToClipboard(bp.lineId, 'LINE ID')}
              className="flex items-center gap-1.5 bg-[#06C755] text-white px-3 py-2 rounded-xl text-xs font-semibold hover:opacity-90 active:scale-95 transition-all">
              💬 LINE 복사
            </button>
          )}
          {bp?.telegramId && (
            <button onClick={() => copyToClipboard(bp.telegramId, 'Telegram ID')}
              className="flex items-center gap-1.5 bg-[#2CA5E0] text-white px-3 py-2 rounded-xl text-xs font-semibold hover:opacity-90 active:scale-95 transition-all">
              ✈️ 텔레그램 복사
            </button>
          )}
          {bp?.contactNumber && (
            <button onClick={() => copyToClipboard(bp.contactNumber, '전화번호')}
              className="flex items-center gap-1.5 bg-gray-100 text-[#111111] px-3 py-2 rounded-xl text-xs font-semibold hover:bg-gray-200 active:scale-95 transition-all">
              📞 전화번호 복사
            </button>
          )}
        </div>

        {/* Desktop apply */}
        <div className="hidden md:block">
          {applied ? (
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
              <p className="text-green-700 font-semibold">✓ 지원 완료!</p>
            </div>
          ) : user?.role === 'USER' ? (
            <div className="space-y-3">
              <textarea
                className="input h-24 resize-none"
                placeholder="지원 메시지 (선택)"
                value={message}
                onChange={e => setMessage(e.target.value)}
              />
              <button className="btn-primary w-full !py-3" onClick={handleApply} disabled={applying}>
                {applying ? '지원 중...' : '지원하기'}
              </button>
            </div>
          ) : !user ? (
            <button className="btn-primary w-full !py-3" onClick={() => navigate('/login')}>
              로그인 후 지원하기
            </button>
          ) : null}
        </div>
      </motion.div>

      {/* Mobile sticky apply button */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 shadow-top px-4 py-3 z-40">
        {applied ? (
          <div className="bg-green-50 rounded-xl px-4 py-3 text-center text-green-700 font-semibold">✓ 지원 완료!</div>
        ) : user?.role === 'USER' ? (
          <button className="btn-primary w-full !py-3.5" onClick={handleApply} disabled={applying}>
            {applying ? '지원 중...' : '지원하기'}
          </button>
        ) : !user ? (
          <button className="btn-primary w-full !py-3.5" onClick={() => navigate('/login')}>
            로그인 후 지원하기
          </button>
        ) : null}
      </div>
    </div>
  );
}
