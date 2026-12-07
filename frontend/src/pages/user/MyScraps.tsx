import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { INDUSTRY_LABEL, JobCardData, formatSalary } from '../../lib/jobMeta';

export default function MyScraps() {
  const [jobs, setJobs] = useState<JobCardData[] | null>(null);

  useEffect(() => {
    api.get('/jobs/my/scraps').then(r => setJobs(r.data)).catch(() => setJobs([]));
  }, []);

  async function unscrap(id: string) {
    await api.post(`/jobs/${id}/scrap`).catch(() => {});
    setJobs(prev => prev?.filter(j => j.id !== id) ?? null);
  }

  return (
    <div className="space-y-4">
      <span className="inline-flex h-11 px-5 rounded-full bg-[var(--ga-red)] text-white text-[16px] font-semibold items-center">
        📌 스크랩한 공고 {jobs?.length ?? 0}건
      </span>
      {jobs === null ? (
        <div className="bg-white rounded-2xl py-12 text-center text-gray-400">불러오는 중…</div>
      ) : jobs.length === 0 ? (
        <div className="bg-white rounded-2xl py-12 text-center text-gray-400">
          찜한 공고가 없어요<br />
          <Link to="/" className="inline-block mt-3 text-[var(--ga-red)] font-semibold">공고 보러 가기 →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map(j => {
            const sal = formatSalary(j);
            return (
              <div key={j.id} className="bg-white rounded-2xl p-4 flex items-center gap-3 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
                <Link to={`/jobs/${j.id}`} className="flex-1 min-w-0">
                  <p className="text-[16px] font-bold text-[#222] truncate">{j.title}</p>
                  <p className="text-[13px] text-gray-500 truncate mt-0.5">{j.regionCity} {j.regionDetail} · {INDUSTRY_LABEL[j.industry] ?? '기타'}</p>
                  <p className="text-[15px] mt-1"><span className="text-[#444] mr-2">{sal.type}</span><span className="text-[var(--ga-red)] font-semibold">{sal.amount}</span></p>
                </Link>
                <button onClick={() => unscrap(j.id)} className="flex-shrink-0 h-9 px-3 rounded-lg border border-[var(--ga-red)] text-[var(--ga-red)] text-sm">♥ 해제</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
