import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  EMPLOYMENT_LABEL, INDUSTRY_LABEL, REGIONS, formatSalary, regionCities, smsHref, telHref,
} from '../lib/jobMeta';

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  nickname: string;
}

function fmtDate(s: string, withTime = false) {
  const d = new Date(s);
  const p = (n: number) => String(n).padStart(2, '0');
  const date = `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
  return withTime ? `${date} ${p(d.getHours())}:${p(d.getMinutes())}` : date;
}

/** 본문: HTML이면 정화해서, 아니면 줄바꿈 그대로 */
function Description({ html }: { html: string }) {
  const looksHtml = /<[a-z][\s\S]*>/i.test(html);
  if (!looksHtml) return <p className="whitespace-pre-line">{html}</p>;
  const clean = DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form', 'input'], FORBID_ATTR: ['style'] });
  return <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: clean }} />;
}

function Tabs({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  const labels = ['근무정보', '상세정보', '후기&댓글'];
  return (
    <div className="flex border-t-2 border-[#222]">
      {labels.map((l, i) => (
        <button
          key={l}
          onClick={() => onPick(i)}
          className={`flex-1 h-[52px] text-[16px] border-b border-r border-gray-200 first:border-l ${active === i ? 'bg-white font-bold text-[#222] border-b-white' : 'bg-[#F0F1F3] text-[#666]'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-2.5">
      <dt className="w-[72px] flex-shrink-0 text-[15px] font-bold text-[#222]">{label}</dt>
      <dd className="flex-1 min-w-0 text-[15px] text-[#333] leading-relaxed">{children}</dd>
    </div>
  );
}

function Comments({ jobId }: { jobId: string }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ comments: Comment[]; total: number; pages: number } | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  function load(p: number) {
    api.get(`/jobs/${jobId}/comments`, { params: { page: p } }).then(r => setData(r.data)).catch(() => {});
  }
  useEffect(() => { load(page); }, [jobId, page]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true); setErr('');
    try {
      await api.post(`/jobs/${jobId}/comments`, { content: text });
      setText('');
      // 새 댓글은 맨 뒤 페이지에 붙음
      const r = await api.get(`/jobs/${jobId}/comments`, { params: { page: 1 } });
      const last = r.data.pages;
      if (last === page) load(page); else setPage(last);
    } catch (e: any) {
      setErr(e?.response?.data?.error || '등록하지 못했어요');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('댓글을 지울까요?')) return;
    await api.delete(`/jobs/comments/${id}`).catch(() => {});
    load(page);
  }

  return (
    <div>
      {user ? (
        <form onSubmit={submit} className="mb-5">
          <textarea
            className="w-full h-24 p-3 rounded-xl border border-gray-200 text-base outline-none resize-none focus:border-[var(--ga-red)]"
            placeholder="근무 후기나 궁금한 점을 남겨 주세요 (500자)"
            maxLength={500}
            value={text}
            onChange={e => setText(e.target.value)}
          />
          {err && <p className="text-sm text-[var(--ga-red)] mt-1">{err}</p>}
          <div className="flex justify-end mt-2">
            <button disabled={busy || !text.trim()} className="h-10 px-5 rounded-lg bg-[var(--ga-red)] text-white text-sm font-semibold disabled:opacity-50">
              {busy ? '등록 중…' : '댓글 등록'}
            </button>
          </div>
        </form>
      ) : (
        <p className="mb-5 py-4 rounded-xl bg-[#F6F7F8] text-center text-[15px] text-[#666]">로그인한 회원만 댓글 등록이 가능합니다.</p>
      )}

      <p className="text-[16px] font-bold text-[#222] mb-1">회원님들의 소중한 댓글</p>
      <p className="text-sm text-gray-400 mb-3">댓글 {data?.total ?? 0} / {data?.pages ?? 1} 페이지</p>

      <ul className="divide-y divide-gray-100">
        {data?.comments.map(c => (
          <li key={c.id} className="py-3.5">
            <div className="flex items-center justify-between text-sm text-gray-500 mb-1.5">
              <span><b className="text-[#333]">{c.nickname}</b> · {fmtDate(c.createdAt)}</span>
              {(user?.id === c.userId || user?.role === 'ADMIN') && (
                <button onClick={() => remove(c.id)} className="text-xs text-gray-400 hover:text-[var(--ga-red)]">삭제</button>
              )}
            </div>
            <p className="text-[15px] text-[#333] whitespace-pre-line break-words">{c.content}</p>
          </li>
        ))}
        {data && data.comments.length === 0 && <li className="py-8 text-center text-gray-400 text-sm">첫 댓글을 남겨 보세요</li>}
      </ul>

      {data && data.pages > 1 && (
        <div className="flex justify-center gap-1.5 mt-4">
          {Array.from({ length: data.pages }, (_, i) => i + 1).slice(Math.max(0, page - 5), Math.max(0, page - 5) + 10).map(p => (
            <button key={p} onClick={() => setPage(p)}
              className={`w-9 h-9 rounded-lg text-sm ${p === page ? 'bg-[var(--ga-red)] text-white font-bold' : 'bg-[#F3F4F6] text-[#555]'}`}>
              {p}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [tab, setTab] = useState(0);
  const [scrap, setScrap] = useState<{ count: number; scrapped: boolean }>({ count: 0, scrapped: false });
  const [applied, setApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const sections = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];

  useEffect(() => {
    setJob(null); setNotFound(false);
    api.get(`/jobs/${id}`).then(r => {
      setJob(r.data);
      document.title = `${r.data.title} · 포켓알바`;
    }).catch(() => setNotFound(true));
    api.get(`/jobs/${id}/scrap`).then(r => setScrap(r.data)).catch(() => {});
  }, [id, user?.id]);

  function goTab(i: number) {
    setTab(i);
    const el = sections[i].current;
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 76, behavior: 'smooth' });
  }

  async function toggleScrap() {
    if (!user) { alert('로그인 후 찜할 수 있어요'); return; }
    try {
      const r = await api.post(`/jobs/${id}/scrap`);
      setScrap(r.data);
    } catch { /* 무시 */ }
  }

  async function apply() {
    if (!user) { navigate('/login'); return; }
    setApplying(true);
    try {
      await api.post(`/jobs/${id}/apply`, {});
      setApplied(true);
    } catch (e: any) {
      alert(e.response?.data?.error || '지원하지 못했어요');
    } finally {
      setApplying(false);
    }
  }

  if (notFound) {
    return (
      <div className="bg-white rounded-2xl py-16 text-center">
        <p className="text-gray-500 mb-4">마감됐거나 없는 공고예요</p>
        <Link to="/" className="inline-flex h-10 px-5 rounded-lg bg-[var(--ga-red)] text-white text-sm font-semibold items-center">목록으로</Link>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="bg-white rounded-2xl p-5 space-y-4 animate-pulse">
        <div className="skeleton h-10 w-48 rounded-full" />
        <div className="skeleton h-7 w-3/4 rounded" />
        <div className="skeleton h-40 w-full rounded-xl" />
      </div>
    );
  }

  const bp = job.businessProfile ?? {};
  const phone: string | undefined = bp.contactNumber || undefined;
  const sal = formatSalary(job);
  const region = REGIONS.find(r => regionCities(r.name).some(n => job.regionCity?.includes(n)));
  const tags: string[] = [
    ...(job.keywords ?? []).map((k: any) => k.keyword.name),
    ...(job.benefits ?? []).map((b: any) => b.keyword.name),
  ];
  const canApply = !user || user.role === 'USER';

  return (
    <div className="pb-24">
      <div className="bg-white rounded-2xl px-4 md:px-6 pt-5 pb-6 shadow-[0_1px_4px_rgba(0,0,0,0.06)]">
        {/* 지역 경로 */}
        <Link
          to={region ? `/region/${region.slug}` : '/'}
          className="inline-flex h-11 px-5 rounded-full bg-[var(--ga-red)] text-white text-[16px] font-semibold items-center shadow-sm"
        >
          {job.regionCity} {job.regionDetail} {INDUSTRY_LABEL[job.industry] ?? ''}
        </Link>

        <h1 className="flex items-start gap-2 mt-5 text-[21px] font-bold text-[#222] leading-snug">
          <span aria-hidden>📢</span>
          <span>{job.title}</span>
        </h1>

        <div className="flex items-center justify-between gap-2 mt-4 mb-4">
          <p className="min-w-0 text-[13px] text-gray-400 truncate">🕒 {fmtDate(job.updatedAt || job.createdAt)} 업데이트</p>
          <div className="flex flex-shrink-0 gap-1.5 whitespace-nowrap">
            <button onClick={toggleScrap}
              className={`h-9 px-3 rounded-lg border text-sm flex items-center gap-1 ${scrap.scrapped ? 'border-[var(--ga-red)] text-[var(--ga-red)]' : 'border-gray-200 text-[#555]'}`}>
              {scrap.scrapped ? '♥' : '♡'} 찜 {scrap.count}
            </button>
            <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
              className="h-9 px-3 rounded-lg border border-gray-200 text-sm text-[#555]">☰ 목록</button>
          </div>
        </div>

        <Tabs active={tab} onPick={goTab} />

        {/* 근무정보 */}
        <div ref={sections[0]} className="pt-5">
          <dl>
            {phone && <InfoRow label="연락처"><a href={telHref(phone)} className="text-[#222]">{phone}</a></InfoRow>}
            {bp.businessName && <InfoRow label="업체명">{bp.businessName}</InfoRow>}
            <InfoRow label="근무지역">{job.regionCity} {job.regionDetail}{bp.businessAddress ? ` · ${bp.businessAddress}` : ''}</InfoRow>
            <InfoRow label="급여"><span className="mr-2">{sal.type}</span><b className="text-[var(--ga-red)]">{sal.amount}</b></InfoRow>
            <InfoRow label="고용형태">{EMPLOYMENT_LABEL[job.employmentType] ?? job.employmentType}</InfoRow>
            {tags.length > 0 && (
              <InfoRow label="테마">
                <span className="text-[#444]">{tags.map(t => `#${t.replace(/\s+/g, '')}`).join(' ')}</span>
              </InfoRow>
            )}
            <InfoRow label="조회">{(job.viewCount ?? 0).toLocaleString()}회</InfoRow>
          </dl>

          {phone ? (
            <div className="grid grid-cols-2 gap-2.5 mt-5">
              <a href={telHref(phone)} className="h-[52px] rounded-xl bg-[var(--ga-red)] text-white text-[16px] font-semibold flex items-center justify-center gap-1.5">📞 전화문의</a>
              <a href={smsHref(phone)} className="h-[52px] rounded-xl bg-[#333] text-white text-[16px] font-semibold flex items-center justify-center gap-1.5">💬 문자문의</a>
            </div>
          ) : null}
          <p className="text-center text-[15px] text-[#555] mt-4">
            <b className="text-[var(--ga-red)]">포켓알바 보고 연락 드렸습니다.</b> 라고 하시면 됩니다.
          </p>

          {(bp.kakaoId || bp.telegramId || bp.lineId) && (
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {bp.kakaoId && <CopyChip label="카카오톡" value={bp.kakaoId} cls="bg-[#FEE500] text-[#3A1D1D]" />}
              {bp.telegramId && <CopyChip label="텔레그램" value={bp.telegramId} cls="bg-[#2CA5E0] text-white" />}
              {bp.lineId && <CopyChip label="LINE" value={bp.lineId} cls="bg-[#06C755] text-white" />}
            </div>
          )}
        </div>

        {/* 상세정보 */}
        <div ref={sections[1]} className="pt-8">
          <Tabs active={1} onPick={goTab} />
          <div className="pt-5 text-[16px] text-[#333] leading-[1.8]">
            {job.mainImage && <img src={job.mainImage} alt="" className="w-full rounded-xl mb-4" />}
            {job.companyImages?.map((img: any) => (
              <img key={img.id} src={img.url} alt="" loading="lazy" className="w-full rounded-xl mb-4" />
            ))}
            <Description html={job.description || ''} />
          </div>
        </div>

        {/* 후기&댓글 */}
        <div ref={sections[2]} className="pt-8">
          <Tabs active={2} onPick={goTab} />
          <div className="pt-5">
            <Comments jobId={job.id} />
          </div>
        </div>

        {/* 주의사항 */}
        <div className="mt-8 rounded-xl bg-[#F6F7F8] p-4 text-[13px] text-[#666] leading-relaxed">
          <p className="font-bold text-[#333] mb-1.5">주의사항</p>
          <p>- 공고 내용은 업체가 직접 등록한 내용이에요. 실제와 다르면 고객센터로 알려 주세요.</p>
          <p>- 선입금·신분증 요구·숙소 강요 등은 불법일 수 있어요. 이런 요구를 받으면 바로 신고해 주세요.</p>
        </div>
      </div>

      {/* 하단 고정 지원 버튼 (일반 회원·비회원) */}
      {canApply && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 px-4 py-3">
          <div className="max-w-[728px] mx-auto">
            {applied ? (
              <div className="h-[52px] rounded-xl bg-green-50 text-green-700 font-semibold flex items-center justify-center">✓ 지원 완료!</div>
            ) : (
              <button onClick={apply} disabled={applying}
                className="w-full h-[52px] rounded-xl bg-[var(--ga-red)] text-white text-[17px] font-semibold disabled:opacity-60">
                {!user ? '로그인 후 지원하기' : applying ? '지원 중…' : '지원하기'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CopyChip({ label, value, cls }: { label: string; value: string; cls: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => navigator.clipboard?.writeText(value).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); })}
      className={`h-9 px-3.5 rounded-lg text-sm font-semibold ${cls}`}
    >
      {done ? '복사됨' : `${label} ID 복사`}
    </button>
  );
}
