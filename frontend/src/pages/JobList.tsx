import { useEffect, useState, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import api from '../lib/api';
import JobCard from '../components/JobCard';
import SkeletonCard from '../components/SkeletonCard';

const CATEGORIES = [
  { value: '', label: '모든공고', icon: '/icons/모든공고.svg' },
  { value: 'KARAOKE', label: '노래주점', icon: '/icons/노래주점.svg' },
  { value: 'BAR', label: '바', icon: '/icons/바.svg' },
  { value: 'ROOM_SALON', label: '룸싸롱', icon: '/icons/룸싸롱.svg' },
  { value: 'TEN5', label: '텐쩜오', icon: '/icons/텐쩜오.svg' },
  { value: 'MASSAGE', label: '마사지', icon: '/icons/마사지.svg' },
  { value: 'HOST', label: '호스트', icon: '/icons/호스트.svg' },
  { value: 'OTHER', label: '기타', icon: '/icons/기타.svg' },
];

const SALARY_TYPES = [
  { value: '', label: '전체' },
  { value: 'NEGOTIABLE', label: '협의' },
  { value: 'HOURLY', label: '시급' },
  { value: 'DAILY', label: '일급' },
  { value: 'MONTHLY', label: '월급' },
  { value: 'SHORT_TERM', label: '단기' },
];

const LIMIT = 18;

export default function JobList() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [industry, setIndustry] = useState('');
  const [salary, setSalary] = useState('');
  const [city, setCity] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const isFirstLoad = useRef(true);

  // Filter panel state
  const [filterOpen, setFilterOpen] = useState(false);
  const [allKeywords, setAllKeywords] = useState<any[]>([]);
  const [allBenefits, setAllBenefits] = useState<any[]>([]);
  // Temp filter state (inside panel, applied on confirm)
  const [tmpIndustry, setTmpIndustry] = useState('');
  const [tmpSalary, setTmpSalary] = useState('');
  const [tmpKeywords, setTmpKeywords] = useState<string[]>([]);
  const [tmpBenefits, setTmpBenefits] = useState<string[]>([]);
  // Applied keyword filters
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([]);

  // Fetch keywords on mount
  useEffect(() => {
    api.get('/jobs/keywords').then(r => {
      setAllKeywords(r.data.filter((k: any) => k.type === 'JOB'));
      setAllBenefits(r.data.filter((k: any) => k.type === 'BENEFIT'));
    }).catch(() => {});
  }, []);

  // 필터 변경 시 리셋
  useEffect(() => {
    setJobs([]);
    setPage(1);
    setHasMore(true);
    isFirstLoad.current = true;
  }, [industry, salary, city, selectedKeywords, selectedBenefits]);

  // 데이터 로드
  useEffect(() => {
    if (!hasMore && page > 1) return;
    const isFirst = page === 1;
    if (isFirst) setLoading(true);
    else setLoadingMore(true);

    const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
    if (industry) params.set('industry', industry);
    if (salary) params.set('salary', salary);
    if (city) params.set('city', city);
    if (selectedKeywords.length) params.set('keywords', selectedKeywords.join(','));
    if (selectedBenefits.length) params.set('benefits', selectedBenefits.join(','));

    api.get(`/jobs?${params}`).then(r => {
      const newJobs = r.data.jobs;
      setTotal(r.data.total);
      setJobs(prev => isFirst ? newJobs : [...prev, ...newJobs]);
      setHasMore(newJobs.length === LIMIT);
    }).finally(() => {
      setLoading(false);
      setLoadingMore(false);
      isFirstLoad.current = false;
    });
  }, [page, industry, salary, city, selectedKeywords, selectedBenefits]);

  const handleObserver = useCallback((entries: IntersectionObserverEntry[]) => {
    if (entries[0].isIntersecting && !loadingMore && !loading && hasMore) {
      setPage(p => p + 1);
    }
  }, [loadingMore, loading, hasMore]);

  useEffect(() => {
    const observer = new IntersectionObserver(handleObserver, { threshold: 0.1 });
    if (sentinelRef.current) observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [handleObserver]);

  function openFilter() {
    setTmpIndustry(industry);
    setTmpSalary(salary);
    setTmpKeywords([...selectedKeywords]);
    setTmpBenefits([...selectedBenefits]);
    setFilterOpen(true);
  }

  function applyFilter() {
    setIndustry(tmpIndustry);
    setSalary(tmpSalary);
    setSelectedKeywords(tmpKeywords);
    setSelectedBenefits(tmpBenefits);
    setFilterOpen(false);
  }

  function resetAll() {
    setTmpIndustry('');
    setTmpSalary('');
    setTmpKeywords([]);
    setTmpBenefits([]);
  }

  function toggleTmp<T>(arr: T[], val: T): T[] {
    return arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val];
  }

  const activeCount = [industry, salary, city, ...selectedKeywords, ...selectedBenefits].filter(Boolean).length;

  return (
    <div>
      {/* Header */}
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-[#111111] mb-1">구인공고</h1>
        <p className="text-sm text-[#6B7280]">총 <span className="font-semibold text-[#111111]">{total.toLocaleString()}</span>개의 공고</p>
      </div>

      {/* Category Cards */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide py-3 mb-4 items-center justify-center -mx-4 px-4">
        {CATEGORIES.map(cat => (
          <button
            key={cat.value}
            onClick={() => setIndustry(cat.value)}
            className={`flex-shrink-0 flex flex-col items-center justify-center gap-1.5 w-[70px] py-3 px-1 rounded-xl transition-all shadow-[0_0_12px_rgba(0,0,0,0.10)] bg-white ${industry === cat.value ? 'ring-2 ring-[#6067D2]' : ''}`}
          >
            <img src={cat.icon} alt={cat.label} className="w-9 h-9 mx-auto" />
            <span className={`text-[10px] text-center w-full leading-tight font-medium ${industry === cat.value ? 'text-[#6067D2]' : 'text-gray-600'}`}>
              {cat.label}
            </span>
          </button>
        ))}
      </div>

      {/* Region search + Filter button row */}
      <div className="flex gap-2 mb-4">
        <div className="flex gap-2 flex-1">
          <input
            className="input !py-2 flex-1"
            placeholder="지역 검색 (예: 서울)"
            value={cityInput}
            onChange={e => setCityInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && setCity(cityInput)}
          />
          <button onClick={() => setCity(cityInput)} className="btn-secondary !py-2 !px-4 flex-shrink-0">검색</button>
        </div>
        <button
          onClick={openFilter}
          className="relative flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 bg-white text-sm font-medium hover:bg-gray-50 transition-colors flex-shrink-0"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/>
          </svg>
          필터
          {activeCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-[#6067D2] text-white text-[9px] rounded-full flex items-center justify-center font-bold">{activeCount}</span>
          )}
        </button>
      </div>

      {/* Active filter chips */}
      <AnimatePresence>
        {(city || selectedKeywords.length > 0 || selectedBenefits.length > 0) && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap gap-2 mb-4">
            {city && (
              <span className="flex items-center gap-1 text-xs bg-primary-50 text-primary-600 px-3 py-1 rounded-full font-medium">
                📍 {city}
                <button onClick={() => { setCity(''); setCityInput(''); }} className="hover:text-red-500 ml-0.5">×</button>
              </span>
            )}
            {selectedKeywords.map(kid => {
              const kw = allKeywords.find(k => k.id === kid);
              return kw ? (
                <span key={kid} className="flex items-center gap-1 text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded-full font-medium">
                  {kw.name}
                  <button onClick={() => setSelectedKeywords(prev => prev.filter(k => k !== kid))} className="hover:text-red-500 ml-0.5">×</button>
                </span>
              ) : null;
            })}
            {selectedBenefits.map(bid => {
              const b = allBenefits.find(k => k.id === bid);
              return b ? (
                <span key={bid} className="flex items-center gap-1 text-xs bg-green-50 text-green-600 px-3 py-1 rounded-full font-medium">
                  ✓ {b.name}
                  <button onClick={() => setSelectedBenefits(prev => prev.filter(k => k !== bid))} className="hover:text-red-500 ml-0.5">×</button>
                </span>
              ) : null;
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Job grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        {loading
          ? Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)
          : jobs.length === 0
            ? (
              <div className="col-span-full text-center py-20">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                  </svg>
                </div>
                <p className="font-semibold text-[#111111] mb-1">검색 결과가 없습니다</p>
                <p className="text-sm text-[#6B7280]">다른 조건으로 검색해보세요</p>
              </div>
            )
            : jobs.map((job, i) => <JobCard key={job.id} job={job} index={i % LIMIT} />)
        }
      </div>

      {loadingMore && (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!hasMore && jobs.length > 0 && (
        <p className="text-center text-sm text-[#9CA3AF] py-8">모든 공고를 불러왔습니다 ✓</p>
      )}

      <div ref={sentinelRef} className="h-10" />

      {/* Filter Panel Overlay */}
      <AnimatePresence>
        {filterOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-[99]"
              onClick={() => setFilterOpen(false)}
            />
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.4 }}
              onDragEnd={(_, info) => { if (info.offset.y > 80) setFilterOpen(false); }}
              className="fixed bottom-0 left-0 right-0 z-[100] bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto"
            >
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
                <div className="w-10 h-1 bg-gray-200 rounded-full" />
              </div>

              <div className="px-5 pb-6">
                {/* Title row */}
                <div className="flex items-center justify-between py-3 mb-2">
                  <h3 className="text-lg font-bold text-gray-900">필터</h3>
                  <button onClick={resetAll} className="text-sm text-gray-400 hover:text-gray-600">초기화</button>
                </div>

                {/* 카테고리 */}
                <div className="mb-5">
                  <p className="text-sm font-semibold text-gray-700 mb-2">카테고리</p>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(cat => (
                      <button
                        key={cat.value}
                        onClick={() => setTmpIndustry(cat.value)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-all ${tmpIndustry === cat.value ? 'bg-[#2B313D] text-white border-[#2B313D]' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}
                      >
                        <img src={cat.icon} alt="" className="w-4 h-4" />
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 급여 종류 */}
                <div className="mb-5">
                  <p className="text-sm font-semibold text-gray-700 mb-2">급여 종류</p>
                  <div className="flex flex-wrap gap-2">
                    {SALARY_TYPES.map(s => (
                      <button
                        key={s.value}
                        onClick={() => setTmpSalary(s.value)}
                        className={`px-3 py-1.5 rounded-full text-sm border transition-all ${tmpSalary === s.value ? 'bg-[#2B313D] text-white border-[#2B313D]' : 'border-gray-200 text-gray-600 hover:border-gray-400'}`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 키워드 */}
                {allKeywords.length > 0 && (
                  <div className="mb-5">
                    <p className="text-sm font-semibold text-gray-700 mb-2">키워드</p>
                    <div className="flex flex-wrap gap-2">
                      {allKeywords.map(k => (
                        <button
                          key={k.id}
                          onClick={() => setTmpKeywords(prev => toggleTmp(prev, k.id))}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-all ${tmpKeywords.includes(k.id) ? 'bg-blue-500 text-white border-blue-500' : 'border-gray-200 text-gray-600 hover:border-blue-300'}`}
                        >
                          {k.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 복리후생 */}
                {allBenefits.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-gray-700 mb-2">복리후생</p>
                    <div className="flex flex-wrap gap-2">
                      {allBenefits.map(k => (
                        <button
                          key={k.id}
                          onClick={() => setTmpBenefits(prev => toggleTmp(prev, k.id))}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-all ${tmpBenefits.includes(k.id) ? 'bg-green-500 text-white border-green-500' : 'border-gray-200 text-gray-600 hover:border-green-300'}`}
                        >
                          ✓ {k.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Apply button */}
                <button
                  onClick={applyFilter}
                  className="w-full py-3.5 bg-[#2B313D] text-white font-bold rounded-xl hover:bg-[#1a1f27] transition-colors"
                >
                  필터 적용하기
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
