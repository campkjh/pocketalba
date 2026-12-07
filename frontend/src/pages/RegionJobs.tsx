import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import {
  INDUSTRIES, INDUSTRY_LABEL, REGIONS, JobCardData,
  formatSalary, regionBySlug, regionCities, telHref,
} from '../lib/jobMeta';

const PAGE_SIZE = 20;

function PhoneIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1L6.6 10.8z" />
    </svg>
  );
}

function RankBadge({ rank }: { rank: number }) {
  if (rank <= 3) {
    const bg = rank === 1 ? 'from-[#F6D06B] to-[#C98B1E]' : rank === 2 ? 'from-[#D9DCE1] to-[#8B9098]' : 'from-[#E7A877] to-[#A45A2A]';
    return (
      <span className={`absolute -top-2 -left-2 z-10 w-9 h-9 rounded-full bg-gradient-to-br ${bg} ring-2 ring-white shadow flex items-center justify-center text-white text-base`} aria-label={`${rank}위`}>
        ★
      </span>
    );
  }
  const bg = rank <= 10 ? 'bg-[var(--ga-red)]' : 'bg-[#BDBDBD]';
  return (
    <span className={`absolute -top-2 -left-2 z-10 w-8 h-8 rounded-full ${bg} ring-2 ring-white text-white text-sm font-bold flex items-center justify-center`}>
      {rank}
    </span>
  );
}

function Thumb({ job, className }: { job: JobCardData; className: string }) {
  if (job.mainImage) {
    return <img src={job.mainImage} alt="" loading="lazy" className={`${className} object-cover`} />;
  }
  return (
    <div className={`${className} bg-gradient-to-br from-[#F7E3E2] to-[#EFD0CE] flex items-center justify-center`}>
      <span className="text-[var(--ga-red)] font-bold text-sm">{INDUSTRY_LABEL[job.industry] ?? '알바'}</span>
    </div>
  );
}

function RankCard({ job, rank }: { job: JobCardData; rank: number }) {
  const phone = job.businessProfile?.contactNumber;
  const place = job.regionDetail || job.regionCity;
  return (
    <div className="relative">
      <RankBadge rank={rank} />
      <div className="bg-white rounded-2xl p-2 shadow-[0_1px_4px_rgba(0,0,0,0.06)] h-full flex flex-col">
        <Link to={`/jobs/${job.id}`}>
          <Thumb job={job} className="w-full aspect-[4/3] rounded-xl" />
        </Link>
        <div className="flex items-center gap-1.5 px-1 pt-2.5 pb-1">
          <Link to={`/jobs/${job.id}`} className="flex-1 min-w-0 text-[15px] font-bold text-[#222] truncate">
            {place} {job.businessProfile?.businessName || job.title}
          </Link>
          {phone && (
            <a href={telHref(phone)} className="flex-shrink-0 w-7 h-7 rounded-lg bg-[var(--ga-red)] text-white flex items-center justify-center" aria-label="전화하기">
              <PhoneIcon className="w-4 h-4" />
            </a>
          )}
        </div>
        {phone && <p className="hidden md:block px-1 pb-1 text-right text-[15px] text-[var(--ga-red)]">{phone}</p>}
      </div>
    </div>
  );
}

function ListRow({ job }: { job: JobCardData }) {
  const sal = formatSalary(job);
  return (
    <Link to={`/jobs/${job.id}`} className="block bg-white rounded-2xl p-3 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
      <div className="flex gap-3">
        <Thumb job={job} className="w-[120px] md:w-[150px] aspect-[3/2] rounded-lg flex-shrink-0" />
        <div className="flex-1 min-w-0 pt-0.5">
          <p className="text-[16px] font-bold text-[#222] truncate">{job.title}</p>
          <p className="text-[13px] text-gray-500 truncate mt-0.5">
            {job.regionCity} {job.regionDetail} · {INDUSTRY_LABEL[job.industry] ?? '기타'}
            {job.businessProfile?.businessName ? ` · ${job.businessProfile.businessName}` : ''}
          </p>
          <p className="mt-1.5 text-[15px]">
            <span className="text-[#444] mr-2">{sal.type}</span>
            <span className="text-[var(--ga-red)] font-semibold">{sal.amount}</span>
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between mt-2 pt-1">
        <p className="text-[14px] text-gray-400">
          view <span className="text-[var(--ga-red)] font-semibold mr-3">{(job.viewCount ?? 0).toLocaleString()}</span>
          찜 <span className="text-[var(--ga-red)] font-semibold">{(job._count?.scraps ?? 0).toLocaleString()}</span>
        </p>
        <span className="text-[15px] font-bold text-[#6B3FA0]">공고상세</span>
      </div>
    </Link>
  );
}

export default function RegionJobs() {
  const { slug } = useParams<{ slug?: string }>();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const region = regionBySlug(slug);
  const industry = params.get('industry') ?? '';
  const q = params.get('q') ?? '';
  const regionName = region?.name ?? '전체';
  const cityParam = region ? regionCities(region.name).join(',') : '';

  const [ranking, setRanking] = useState<JobCardData[] | null>(null);
  const [jobs, setJobs] = useState<JobCardData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [searchOpen, setSearchOpen] = useState(!!q);
  const [searchText, setSearchText] = useState(q);
  const [copied, setCopied] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const reqId = useRef(0);

  // 없는 지역 주소면 메인으로
  useEffect(() => {
    if (slug && !region) navigate('/', { replace: true });
  }, [slug, region, navigate]);

  useEffect(() => {
    document.title = `${regionName === '전체' ? '' : `${regionName} `}알바 순위 · 포켓알바`;
  }, [regionName]);

  // 순위 (지역·업종 바뀔 때)
  useEffect(() => {
    setRanking(null);
    api.get('/jobs/ranking', { params: { city: cityParam || undefined, industry: industry || undefined } })
      .then(r => setRanking(r.data))
      .catch(() => setRanking([]));
  }, [cityParam, industry]);

  // 목록 첫 페이지 다시 받기
  useEffect(() => {
    setJobs([]); setPage(1); setDone(false); setTotal(0);
  }, [cityParam, industry, q]);

  const loadPage = useCallback(async (p: number) => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const r = await api.get('/jobs', {
        params: { city: cityParam || undefined, industry: industry || undefined, keyword: q || undefined, page: p, limit: PAGE_SIZE },
      });
      if (id !== reqId.current) return; // 그사이 조건이 바뀜
      setTotal(r.data.total);
      setJobs(prev => (p === 1 ? r.data.jobs : [...prev, ...r.data.jobs]));
      if (p * PAGE_SIZE >= r.data.total || r.data.jobs.length === 0) setDone(true);
    } catch {
      if (id === reqId.current) setDone(true);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [cityParam, industry, q]);

  useEffect(() => { loadPage(page); }, [page, loadPage]);

  // 무한 스크롤
  useEffect(() => {
    const el = sentinel.current;
    if (!el || done) return;
    const io = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !loading) setPage(p => p + 1);
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [done, loading, jobs.length]);

  function setIndustry(v: string) {
    const next = new URLSearchParams(params);
    if (v) next.set('industry', v); else next.delete('industry');
    setParams(next, { replace: true });
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(params);
    const t = searchText.trim();
    if (t) next.set('q', t); else next.delete('q');
    setParams(next, { replace: true });
  }

  function copyAddress() {
    navigator.clipboard?.writeText(window.location.origin).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  }

  return (
    <div className="space-y-5">
      {/* 주소 안내 */}
      <div className="bg-white rounded-2xl px-5 py-4 flex items-center gap-4 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
        <span className="text-4xl" aria-hidden>🔗</span>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] text-[#333]">
            주소안내 <b className="text-[var(--ga-red)]">{window.location.host}</b>
          </p>
          <p className="text-xs text-gray-400 mt-0.5">즐겨찾기 해두고 편하게 찾아오세요</p>
        </div>
        <button onClick={copyAddress} className="flex-shrink-0 h-9 px-3 rounded-lg bg-[#F3F4F6] text-sm text-[#555]">
          {copied ? '복사됨' : '주소복사'}
        </button>
      </div>

      {/* 지역 칩 */}
      <div className="-mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="flex gap-2 w-max">
          <Link to={`/${industry ? `?industry=${industry}` : ''}`}
            className={`h-9 px-4 rounded-full text-sm font-semibold flex items-center ${!region ? 'bg-[#333] text-white' : 'bg-white text-[#555]'}`}>
            전체
          </Link>
          {REGIONS.map(r => (
            <Link key={r.slug} to={`/region/${r.slug}${industry ? `?industry=${industry}` : ''}`}
              className={`h-9 px-4 rounded-full text-sm font-semibold flex items-center ${region?.slug === r.slug ? 'bg-[#333] text-white' : 'bg-white text-[#555]'}`}>
              {r.name}
            </Link>
          ))}
        </div>
      </div>

      {/* 순위 */}
      <div className="flex items-center justify-between gap-2">
        <span className="h-11 px-5 rounded-full bg-[var(--ga-red)] text-white text-[16px] font-semibold flex items-center shadow-sm">
          {regionName === '전체' ? '전체' : regionName}알바 순위
        </span>
        <Link to="/map" className="h-11 px-4 rounded-full bg-[#E5E7EB] text-[#777] text-[15px] flex items-center">
          위치기반 {regionName === '전체' ? '' : regionName}알바 보기
        </Link>
      </div>

      {/* 업종 칩 */}
      <div className="-mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="flex gap-1.5 w-max">
          {INDUSTRIES.map(i => (
            <button key={i.value || 'all'} onClick={() => setIndustry(i.value)}
              className={`h-8 px-3.5 rounded-full text-[13px] font-semibold border ${industry === i.value ? 'border-[var(--ga-red)] text-[var(--ga-red)] bg-white' : 'border-transparent bg-white text-[#777]'}`}>
              {i.label}
            </button>
          ))}
        </div>
      </div>

      {ranking === null ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-2"><div className="skeleton w-full aspect-[4/3] rounded-xl" /><div className="skeleton h-4 w-3/4 rounded mt-3 mb-1" /></div>
          ))}
        </div>
      ) : ranking.length === 0 ? (
        <div className="bg-white rounded-2xl py-12 text-center text-gray-400">아직 등록된 공고가 없어요</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3 gap-y-4 pt-1">
          {ranking.map((j, i) => <RankCard key={j.id} job={j} rank={i + 1} />)}
        </div>
      )}

      {/* 검색 */}
      {searchOpen && (
        <form onSubmit={submitSearch} className="bg-white rounded-2xl p-3 flex gap-2 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
          <input
            className="flex-1 min-w-0 h-11 px-4 rounded-xl border border-gray-200 text-base outline-none focus:border-[var(--ga-red)]"
            placeholder="검색어를 입력해 주세요."
            value={searchText}
            onChange={e => setSearchText(e.target.value)}
            autoFocus={!q}
          />
          <button className="w-12 h-11 rounded-xl bg-[var(--ga-red)] text-white flex items-center justify-center" aria-label="검색">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="M20 20l-4-4" /></svg>
          </button>
        </form>
      )}

      {/* 전체 목록 */}
      <div className="flex items-center justify-between gap-2 pt-2">
        <span className="h-11 px-5 rounded-full bg-[var(--ga-red)] text-white text-[16px] font-semibold flex items-center shadow-sm">
          {regionName === '전체' ? '' : `${regionName} `}전체 목록 {total.toLocaleString()} 건
        </span>
        <button onClick={() => setSearchOpen(o => !o)} className="h-11 px-4 rounded-full bg-[#E5E7EB] text-[#777] text-[15px]">
          {searchOpen ? '검색창닫기' : '검색창열기'}
        </button>
      </div>

      {q && (
        <p className="text-sm text-gray-500">
          '<b className="text-[#333]">{q}</b>' 검색 결과
          <button className="ml-2 underline" onClick={() => { setSearchText(''); const n = new URLSearchParams(params); n.delete('q'); setParams(n, { replace: true }); }}>지우기</button>
        </p>
      )}

      <div className="space-y-3">
        {jobs.map(j => <ListRow key={j.id} job={j} />)}
        {!loading && done && jobs.length === 0 && (
          <div className="bg-white rounded-2xl py-12 text-center text-gray-400">조건에 맞는 공고가 없어요</div>
        )}
      </div>

      {!done && <div ref={sentinel} className="h-10" />}
      {loading && (
        <div className="flex justify-center py-4">
          <span className="px-5 py-3 rounded-xl bg-black/70 text-white text-sm">로딩 중…</span>
        </div>
      )}
    </div>
  );
}
