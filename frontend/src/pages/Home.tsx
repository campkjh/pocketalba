import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import JobCard from '../components/JobCard';
import SkeletonCard from '../components/SkeletonCard';
import BannerCarousel from '../components/BannerCarousel';
import Logo from '../components/Logo';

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


const IND_BADGE: Record<string, { label: string; cls: string }> = {
  ROOM_SALON: { label: '룸싸롱', cls: 'bg-purple-100 text-purple-700' },
  KARAOKE: { label: '노래주점', cls: 'bg-amber-100 text-amber-700' },
  MASSAGE: { label: '마사지', cls: 'bg-teal-100 text-teal-700' },
  BAR: { label: '바', cls: 'bg-red-100 text-red-700' },
  HOST: { label: '호스트', cls: 'bg-blue-100 text-blue-700' },
  TEN5: { label: '텐쩜오', cls: 'bg-indigo-100 text-indigo-700' },
  OTHER: { label: '기타', cls: 'bg-gray-100 text-gray-600' },
};

const SAL_TYPE: Record<string, string> = {
  HOURLY: '시급', DAILY: '일급', MONTHLY: '월급', NEGOTIABLE: '협의', SHORT_TERM: '단기',
};

function formatSalary(job: any): string {
  const type = SAL_TYPE[job.salaryType] || '';
  if (job.salaryMin && job.salaryMax)
    return `${type} ${(job.salaryMin / 10000).toFixed(0)}만~${(job.salaryMax / 10000).toFixed(0)}만`;
  if (job.salaryMin) return `${type} ${(job.salaryMin / 10000).toFixed(0)}만~`;
  if (job.salaryMax) return `${type} ~${(job.salaryMax / 10000).toFixed(0)}만`;
  return type;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

function ChevronRight() {
  return (
    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  );
}

// Compact card for HOT / 실시간 sections (horizontal: left=image, right=text)
function CompactJobCard({ job }: { job: any }) {
  const badge = IND_BADGE[job.industry] || { label: '기타', cls: 'bg-gray-100 text-gray-600' };

  return (
    <Link to={`/jobs/${job.id}`} className="flex flex-row rounded-lg overflow-hidden min-h-[80px]">
      <div className="relative flex-shrink-0 w-[45%] bg-gray-100 rounded-lg overflow-hidden">
        {job.mainImage
          ? <img src={job.mainImage} alt="" className="w-full h-full object-cover" />
          : <div className="w-full h-full bg-gray-100 flex items-center justify-center">
              <span className="text-xl font-bold text-gray-400">
                {job.businessProfile?.businessName?.[0]?.toUpperCase() ?? '?'}
              </span>
            </div>
        }
        <span className="absolute top-1 right-1 text-xs font-bold px-1 py-0.5 rounded bg-black/70 text-white leading-tight">
          {badge.label}
        </span>
        {job.jumpedAt && (
          <span className="absolute top-1 left-1 text-xs font-bold px-1 py-0.5 rounded bg-red-500 text-white leading-tight">핫</span>
        )}
      </div>
      <div className="flex flex-col justify-between p-2 flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 line-clamp-3 leading-tight">{job.title}</p>
        <div className="flex flex-wrap gap-1">
          <span className="text-[10px] font-medium bg-[#848CFF] text-white px-1.5 py-0.5 rounded">{formatSalary(job)}</span>
          {job.keywords?.slice(0, 1).map((k: any) => (
            <span key={k.id} className="text-[10px] bg-[#F6F6F6] text-[#999] px-1.5 py-0.5 rounded">{k.keyword.name}</span>
          ))}
        </div>
      </div>
    </Link>
  );
}

// Card for 꿀팁공유 horizontal scroll (shorts/reels content)
function ShortsCard({ short }: { short: any }) {
  return (
    <a href={short.linkUrl || '#'} target="_blank" rel="noreferrer" className="flex-shrink-0 w-[130px] flex flex-col">
      <div className="w-full rounded-lg overflow-hidden bg-gray-200 flex-shrink-0 relative">
        {short.thumbnailUrl
          ? <img src={short.thumbnailUrl} alt="" className="w-full aspect-[258/138] object-cover" />
          : <div className="w-full aspect-[258/138] bg-gray-200 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            </div>
        }
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 bg-black/40 rounded-full flex items-center justify-center">
            <svg className="w-4 h-4 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
          </div>
        </div>
      </div>
      <div className="pt-1.5 flex-1">
        <p className="text-[11px] font-semibold text-gray-800 line-clamp-2 leading-tight">{short.title}</p>
      </div>
    </a>
  );
}

function SectionHeader({ title, to, icon }: { title: string; to?: string; icon?: string }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-1.5">
        {icon && <img src={icon} alt="" className={title === '실시간 공고' || title === '꿀팁공유' || title === 'HOT한 공고' ? 'w-10 h-10' : 'w-5 h-5'} />}
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      </div>
      {to && (
        <Link to={to}><ChevronRight /></Link>
      )}
    </div>
  );
}

const BANK_ACCOUNTS = [
  { icon: '/icons/bank-kb.svg', name: '국민', holder: '최건우', number: '123-12-133190' },
  { icon: '/icons/bank-shinhan.svg', name: '신한', holder: '최건우', number: '123-12-133190' },
  { icon: '/icons/bank-nh.svg', name: '농협', holder: '최건우', number: '123-12-133190' },
  { icon: '/icons/bank-kakao.svg', name: '카카오뱅크', holder: '최건우', number: '123-12-133190' },
];

function BankAccountRow({ icon, name, holder, number }: { icon: string; name: string; holder: string; number: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard.writeText(number).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  }
  return (
    <div className="flex items-center gap-2 py-2">
      <img src={icon} alt={name} className="w-7 h-7 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[11px] text-[#999]">{name} {holder}</p>
        <p className="text-xs font-medium text-[#333]">{number}</p>
      </div>
      <button onClick={copy} className={`text-[10px] font-medium px-2.5 py-1 rounded-lg flex-shrink-0 transition-colors ${copied ? 'bg-green-100 text-green-600' : 'bg-[#F6F6F6] text-[#555] hover:bg-gray-200'}`}>
        {copied ? '복사됨' : '복사'}
      </button>
    </div>
  );
}

function MobileFooter() {
  return (
    <div className="bg-white md:hidden px-4 pt-6 pb-6 mt-2 border-t border-gray-100">
      <Logo className="text-black h-5 w-auto mb-4" />
      {/* 채팅상담 버튼 */}
      <a href="#" className="flex items-center gap-2.5 w-full h-[44px] bg-[#F6F6F6] rounded-xl px-3 mb-4 hover:bg-gray-200 transition-colors">
        <div className="w-7 h-7 rounded-full bg-[#572DFF] flex items-center justify-center flex-shrink-0">
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
            <path d="M10 2C14.418 2 18 5.582 18 10C18 11.473 17.6 12.853 16.905 14.038C16.79 14.233 16.751 14.465 16.81 14.684L17.23 16.25C17.389 16.845 16.845 17.389 16.25 17.23L14.684 16.81C14.465 16.751 14.233 16.79 14.038 16.905C12.853 17.6 11.473 18 10 18C5.582 18 2 14.418 2 10C2 5.582 5.582 2 10 2Z" fill="white"/>
            <path d="M6.864 11.184C7.041 11.082 7.265 11.144 7.377 11.314C8.326 12.758 9.639 13.374 10.863 13.361C12.091 13.348 13.382 12.701 14.285 11.32C14.396 11.15 14.62 11.087 14.797 11.187L16.079 11.914C16.257 12.014 16.319 12.24 16.211 12.412C14.942 14.43 12.959 15.55 10.886 15.571C8.801 15.593 6.782 14.503 5.458 12.417C5.349 12.245 5.41 12.019 5.587 11.918L6.864 11.184Z" fill="#572DFF"/>
          </svg>
        </div>
        <span className="text-sm font-semibold text-[#2C2C2C]">채팅상담</span>
      </a>
      {/* Links */}
      <div className="flex gap-4 text-xs text-[#999999] mb-2">
        <a href="#" className="hover:text-gray-700">이용약관</a>
        <a href="#" className="hover:text-gray-700">개인정보처리방침</a>
        <a href="#" className="hover:text-gray-700">고객지원</a>
      </div>
      <div className="flex gap-4 text-xs text-[#999999] mb-4">
        <a href="#" className="hover:text-gray-700">취소 및 환불 정책</a>
        <a href="#" className="hover:text-gray-700">공지사항</a>
      </div>
      {/* Bank accounts */}
      <div className="border border-gray-100 rounded-xl px-3 py-1 mb-4 divide-y divide-gray-50">
        {BANK_ACCOUNTS.map(b => <BankAccountRow key={b.name} {...b} />)}
      </div>
      <p className="text-[10px] text-[#BBBBBB]">© mylittlealba All rights reserved.</p>
    </div>
  );
}

function SlideIndicator({ count, current }: { count: number; current: number }) {
  if (count <= 1) return null;
  return (
    <div className="flex justify-center gap-1.5 mt-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`rounded-full transition-all duration-300 ${i === current ? 'w-4 h-1.5 bg-[#2B313D]' : 'w-1.5 h-1.5 bg-gray-200'}`} />
      ))}
    </div>
  );
}

function FilterTabs({ filters, active, onChange }: { filters: string[]; active: string; onChange: (f: string) => void }) {
  return (
    <div className="flex gap-2 mb-3 overflow-x-auto scrollbar-hide">
      {filters.map(f => (
        <button
          key={f}
          onClick={() => onChange(f)}
          className="text-[12px] font-medium whitespace-nowrap flex-shrink-0 transition-colors rounded-full"
          style={{
            padding: '7px 10px',
            backgroundColor: active === f ? '#222222' : '#F3F4F6',
            color: active === f ? '#ffffff' : '#6B7280',
          }}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

export default function Home() {
  const [selectedInd, setSelectedInd] = useState('');
  const [hotFilter, setHotFilter] = useState('전체');
  const [realtimeFilter, setRealtimeFilter] = useState('전체');
  const [jobs, setJobs] = useState<any[]>([]);
  const [shorts, setShorts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [topBanners, setTopBanners] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);

  // Derive dynamic filter tabs from top job keywords
  const jobFilters = ['전체', ...Array.from(
    new Set(jobs.flatMap(j => j.keywords?.map((k: any) => k.keyword.name) ?? []))
  ).slice(0, 4)];

  useEffect(() => {
    const params = new URLSearchParams({ limit: '10' });
    if (selectedInd) params.set('industry', selectedInd);
    setLoading(true);
    Promise.all([
      api.get(`/jobs?${params}`).then(r => setJobs(r.data.jobs || [])).catch(() => setJobs([])),
      api.get('/shorts').then(r => setShorts(Array.isArray(r.data) ? r.data : [])).catch(() => {}),
      api.get('/banners?position=TOP').then(r => setTopBanners(r.data)).catch(() => {}),
      api.get('/notices?limit=1').then(r => {
        const d = r.data;
        setNotices(Array.isArray(d) ? d : (d.notices || []));
      }).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [selectedInd]);

  const compactSkeleton = Array.from({ length: 6 }).map((_, i) => (
    <div key={i} className="flex flex-row rounded-lg overflow-hidden min-h-[80px]">
      <div className="w-[45%] bg-gray-200 animate-pulse flex-shrink-0 rounded-lg" />
      <div className="flex-1 p-2 space-y-1.5">
        <div className="h-4 bg-gray-200 rounded animate-pulse" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-4/5" />
        <div className="h-3 bg-gray-200 rounded animate-pulse w-16 mt-2" />
      </div>
    </div>
  ));

  // 모바일 슬라이드용 그룹화 (4개씩, 최대 3슬라이드)
  const hotMobileGroups = chunkArray(jobs.slice(0, 12), 4).slice(0, 3);
  const recMobileGroups = chunkArray(jobs, 4).slice(0, 3);
  const realtimeMobileGroups = chunkArray(jobs.slice(0, 12), 4).slice(0, 3);

  const hotScrollRef = useRef<HTMLDivElement>(null);
  const recScrollRef = useRef<HTMLDivElement>(null);
  const realtimeScrollRef = useRef<HTMLDivElement>(null);
  const [hotSlide, setHotSlide] = useState(0);
  const [recSlide, setRecSlide] = useState(0);
  const [realtimeSlide, setRealtimeSlide] = useState(0);

  function onScroll(ref: React.RefObject<HTMLDivElement>, setter: (n: number) => void) {
    const el = ref.current;
    if (!el) return;
    setter(Math.round(el.scrollLeft / el.clientWidth));
  }

  return (
    <div className="pb-20 md:pb-4 max-w-[1000px] mx-auto px-4">

      {/* ── Banner Carousel ─────────────────────────────────────── */}
      <div className="bg-white mb-2 -mx-4">
        {topBanners.length > 0 ? (
          <BannerCarousel banners={topBanners} autoPlayMs={3500} />
        ) : (
          <div className="relative bg-gray-100 flex items-center justify-center overflow-hidden select-none" style={{ paddingBottom: `${(126 / 704) * 100}%` }}>
            <div className="absolute inset-0 flex items-center justify-center">
              <button className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/25 rounded-full flex items-center justify-center text-white text-lg">‹</button>
              <div className="text-center px-12">
                <p className="font-black text-lg text-gray-800 leading-snug">새로운 일자리의 총집합 리틀알바</p>
                <p className="text-sm text-gray-500 mt-1">구인구직 1,000건이 넘는 대규모 알바 사이트</p>
              </div>
              <button className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/25 rounded-full flex items-center justify-center text-white text-lg">›</button>
              <span className="absolute bottom-2 right-3 bg-black/30 text-white text-xs px-2 py-0.5 rounded-full">1 / 4</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Category Icons ──────────────────────────────────────── */}
      <div className="bg-white mb-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-4 items-center justify-center">
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setSelectedInd(cat.value)}
              className="flex-shrink-0 flex flex-col items-center justify-center gap-1.5 w-[70px] py-3 px-1 rounded-xl bg-white shadow-[0_0_12px_rgba(0,0,0,0.10)] transition-all"
            >
              <img src={cat.icon} alt={cat.label} className="w-9 h-9 mx-auto" />
              <span className={`text-[10px] text-center w-full leading-tight font-medium ${
                selectedInd === cat.value ? 'text-blue-600' : 'text-gray-600'
              }`}>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── HOT한 공고 ──────────────────────────────────────────── */}
      <div className="bg-white mb-2 px-4 py-4">
        <SectionHeader title="HOT한 공고" to="/jobs" icon="/icons/hot공고.svg" />
        <FilterTabs filters={jobFilters} active={hotFilter} onChange={setHotFilter} />
        {/* Desktop: 3열 2행 그리드 */}
        <div className="hidden md:grid grid-cols-3 grid-rows-2 gap-2">
          {loading ? compactSkeleton : jobs.slice(0, 6).map(job => <CompactJobCard key={job.id} job={job} />)}
        </div>
        {/* Mobile: 1열 4행씩 좌우 슬라이드 */}
        <div ref={hotScrollRef} onScroll={() => onScroll(hotScrollRef, setHotSlide)} className="md:hidden flex overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 gap-0">
          {loading ? (
            <div className="flex-shrink-0 w-full snap-start px-4 grid grid-cols-1 gap-2">
              {compactSkeleton.slice(0, 4)}
            </div>
          ) : hotMobileGroups.map((group, gi) => (
            <div key={gi} className="flex-shrink-0 w-full snap-start px-4 grid grid-cols-1 gap-2">
              {group.map(job => <CompactJobCard key={job.id} job={job} />)}
            </div>
          ))}
        </div>
        <div className="md:hidden"><SlideIndicator count={hotMobileGroups.length} current={hotSlide} /></div>
      </div>

      {/* ── 꿀팁공유 ────────────────────────────────────────────── */}
      <div className="bg-white mb-2 py-4">
        <div className="px-4">
          <SectionHeader title="꿀팁공유" to="/shorts" icon="/icons/꿀팁공유.svg" />
        </div>
        <div className="flex gap-3 overflow-x-auto scrollbar-hide px-4">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-[130px]">
                  <div className="w-full aspect-[258/138] rounded-lg bg-gray-200 animate-pulse mb-2" />
                  <div className="h-3 bg-gray-200 rounded animate-pulse mb-1" />
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4" />
                </div>
              ))
            : shorts.slice(0, 10).map(s => <ShortsCard key={s.id} short={s} />)
          }
        </div>
      </div>

      {/* ── 추천공고 ────────────────────────────────────────────── */}
      <div className="bg-white mb-2 px-4 py-4">
        <SectionHeader title="추천공고" to="/jobs" />
        {/* Desktop: 반응형 그리드 */}
        <div className="hidden md:grid grid-cols-3 lg:grid-cols-5 gap-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : jobs.length === 0
              ? (
                <div className="col-span-full text-center py-8 text-gray-400">
                  <p className="text-sm">공고가 없습니다</p>
                </div>
              )
              : jobs.map((job, i) => <JobCard key={job.id} job={job} index={i} />)
          }
        </div>
        {/* Mobile: 2열 2행씩 좌우 슬라이드 */}
        <div ref={recScrollRef} onScroll={() => onScroll(recScrollRef, setRecSlide)} className="md:hidden flex overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 gap-0">
          {loading ? (
            <div className="flex-shrink-0 w-full snap-start px-4 grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : jobs.length === 0 ? (
            <div className="flex-shrink-0 w-full snap-start px-4 text-center py-8 text-gray-400">
              <p className="text-sm">공고가 없습니다</p>
            </div>
          ) : recMobileGroups.map((group, gi) => (
            <div key={gi} className="flex-shrink-0 w-full snap-start px-4 grid grid-cols-2 gap-3">
              {group.map((job: any, idx: number) => <JobCard key={job.id} job={job} index={gi * 4 + idx} />)}
            </div>
          ))}
        </div>
        <div className="md:hidden"><SlideIndicator count={recMobileGroups.length} current={recSlide} /></div>
      </div>

      {/* ── 실시간 공고 ─────────────────────────────────────────── */}
      <div className="bg-white mb-2 px-4 py-4">
        <SectionHeader title="실시간 공고" to="/jobs" icon="/icons/모든공고.svg" />
        <FilterTabs filters={jobFilters} active={realtimeFilter} onChange={setRealtimeFilter} />
        {/* Desktop: 3열 2행 그리드 */}
        <div className="hidden md:grid grid-cols-3 grid-rows-2 gap-2">
          {loading ? compactSkeleton : jobs.slice(0, 6).map(job => <CompactJobCard key={job.id} job={job} />)}
        </div>
        {/* Mobile: 1열 4행씩 좌우 슬라이드 */}
        <div ref={realtimeScrollRef} onScroll={() => onScroll(realtimeScrollRef, setRealtimeSlide)} className="md:hidden flex overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 gap-0">
          {loading ? (
            <div className="flex-shrink-0 w-full snap-start px-4 grid grid-cols-1 gap-2">
              {compactSkeleton.slice(0, 4)}
            </div>
          ) : realtimeMobileGroups.map((group, gi) => (
            <div key={gi} className="flex-shrink-0 w-full snap-start px-4 grid grid-cols-1 gap-2">
              {group.map(job => <CompactJobCard key={job.id} job={job} />)}
            </div>
          ))}
        </div>
        <div className="md:hidden"><SlideIndicator count={realtimeMobileGroups.length} current={realtimeSlide} /></div>
      </div>

      {/* ── 공지사항 ────────────────────────────────────────────── */}
      {notices.length > 0 && (
        <div className="bg-white mb-2 px-4 py-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white bg-gray-500 px-2 py-0.5 rounded flex-shrink-0">공지사항</span>
            <Link to="/notices" className="flex-1 min-w-0">
              <p className="text-xs text-gray-700 truncate">{notices[0]?.title}</p>
            </Link>
            <span className="text-xs text-gray-400 flex-shrink-0">
              {notices[0]?.createdAt
                ? new Date(notices[0].createdAt).toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' })
                : ''
              }
            </span>
          </div>
        </div>
      )}

      {/* ── Footer (mobile) ─────────────────────────────────────── */}
      <MobileFooter />

    </div>
  );
}
