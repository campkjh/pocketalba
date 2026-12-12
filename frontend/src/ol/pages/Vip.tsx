// ViP 탭: 멤버십 소개 → 상품 → 혜택 → 체험 흐름 → 라이프스타일 → 신청
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import * as Ic from '../icons';
import { BgVideo, errMsg, Field, IMG, OlHeader, SectionTitle, useAdult } from '../ui';

const TIERS = [
  {
    key: 'GOLD', name: 'GOLD', price: '월 500만 원', yearly: '연 6,000만 원', img: 'card-gold.jpg', accent: '#d8b77e',
    perks: ['제휴업장 예약 · 이용', 'VIP 의전 서비스', '월 500만 원 디파짓 제공', '현금처럼 이용대금 차감', '법인 이용내역 · 증빙 관리'],
  },
  {
    key: 'BLACK', name: 'BLACK', price: '월 1,000만 원', yearly: '연 1억 2,000만 원', img: 'card-black.jpg', accent: '#cfd3da',
    perks: ['GOLD 혜택 전체 포함', '제휴업장 최우선 예약', '전담 컨시어지 배정', '프리미엄 의전 서비스', '월 1,000만 원 디파짓 제공', '임직원 대리 예약 · 프라이빗 행사'],
  },
];

const BENEFITS = [
  { img: 'bn-reserve.jpg', t: '업장 예약', d: '제휴업장 예약 대행' },
  { img: 'bn-escort.jpg', t: 'VIP 의전', d: '도착부터 귀가까지' },
  { img: 'bn-concierge.jpg', t: '전담 컨시어지', d: '1:1 전담 매니저' },
  { img: 'bn-receipt.jpg', t: '법인 증빙 지원', d: '이용내역 정리' },
];

const FLOW = [
  { img: 'fl-tap.jpg', t: '체험하기', d: '클릭' },
  { img: 'fl-venue.jpg', t: '업장 선택', d: '제휴업체' },
  { img: 'fl-request.jpg', t: '예약 요청', d: '부장 연결' },
  { img: 'fl-enjoy.jpg', t: '업장 이용', d: '의전 · 이용' },
];

const LIFESTYLE = [
  { key: 'golf', img: 'golf.jpg', en: 'GOLF & RESORT', name: 'PACIFIC LINKS', d: '회원제 골프장 · 리조트 예약 대행' },
  { key: 'yacht', img: 'yacht.jpg', en: 'YACHT & PARTY', name: 'THE YACHT', d: '한강 프라이빗 요트 · 기업 행사' },
  { key: 'villa', img: 'villa.jpg', en: 'PRIVATE VILLA', name: 'MOZAIQ', d: '회원제 별장 연 30박 · 컨시어지' },
];

const COMPARE: [string, string, string, string][] = [
  ['업장 예약', '일반', '우선', '최우선'],
  ['VIP 의전', '기본', '프리미엄', '전담'],
  ['월 디파짓', '500만', '1,000만', '1,000만'],
  ['대리 예약', '—', '가능', '가능'],
  ['전담 컨시어지', '—', '제공', '제공'],
  ['골프 · 요트 · 별장', '별도', '별도', '포함'],
  ['법인 정산 관리', '제공', '제공', '제공'],
];

export default function VipHome() {
  const adult = useAdult();
  const nav = useNavigate();
  return (
    <div>
      <OlHeader />
      {/* 첫 화면 */}
      <section className="relative h-[440px] overflow-hidden">
        <BgVideo src="video/intro.mp4" poster="hero-city.jpg" className="absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#09090b] to-transparent" />
        <div className="relative px-6 pt-14 ol-fade-in">
          <p className="ol-serif text-[13px] tracking-[.34em] text-[var(--ol-gold)]">PRIVATE MEMBERSHIP</p>
          <h1 className="mt-4 ol-serif-kr text-[29px] leading-[1.35] font-semibold">
            비즈니스와 여가를<br />잇는 <span className="ol-gold-text">프라이빗 멤버십</span>
          </h1>
          <p className="mt-4 text-[14px] leading-relaxed text-[var(--ol-sub)]">
            법인 대표 · 임원 · VIP 고객을 위한<br />예약 · 의전 · 접대 통합 컨시어지
          </p>
          <div className="mt-7 grid grid-cols-2 gap-2.5 max-w-[330px]">
            <Link to="/vip/apply/TRIAL" className="h-[48px] ol-btn-gold text-[15px] flex items-center justify-center">체험하기</Link>
            <a href="#tiers" className="h-[48px] ol-btn-line text-[15px] flex items-center justify-center gap-1">멤버십 안내 <Ic.Next size={16} /></a>
          </div>
        </div>
      </section>

      {/* 성인 인증 띠 */}
      {!adult && (
        <div className="mx-4 -mt-2 relative z-10 ol-card-gold px-4 py-3.5 flex items-center gap-3">
          <span className="w-[42px] h-[42px] rounded-full border border-[var(--ol-gold)]/60 flex items-center justify-center ol-serif text-[15px] font-bold text-[var(--ol-gold)] flex-shrink-0">19+</span>
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-semibold">성인 인증 후 이용 가능합니다</p>
            <p className="text-[12px] text-[var(--ol-sub)] mt-0.5">제휴업체 · 커뮤니티는 만 19세 이상</p>
          </div>
          <button onClick={() => nav('/partners')} className="h-[36px] px-3.5 ol-btn-gold text-[13px] flex-shrink-0">성인 인증하기</button>
        </div>
      )}

      {/* 멤버십 상품 */}
      <section id="tiers" className="px-4 pt-10 scroll-mt-16">
        <SectionTitle en="MEMBERSHIP" ko="멤버십 상품" right={<span className="text-[12px] text-[var(--ol-mute)]">100명 한정 · 추천제</span>} />
        <div className="mt-5 space-y-4">
          {TIERS.map(t => (
            <article key={t.key} className="relative overflow-hidden rounded-[4px] border" style={{ borderColor: `${t.accent}55` }}>
              <BgVideo src={`video/card-${t.key.toLowerCase()}.mp4`} poster={t.img} className="absolute inset-0 w-full h-full opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/55 to-black/85" />
              <div className="relative p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="ol-serif text-[30px] font-semibold tracking-[.18em]" style={{ color: t.accent }}>{t.name}</p>
                    <p className="text-[11px] tracking-[.3em] text-white/60 -mt-0.5">MEMBERSHIP</p>
                  </div>
                  <div className="text-right">
                    <p className="ol-serif-kr text-[20px] font-semibold">{t.price}</p>
                    <p className="text-[12px] text-white/55 mt-0.5">{t.yearly}</p>
                  </div>
                </div>
                <ul className="mt-5 space-y-2">
                  {t.perks.map(p => (
                    <li key={p} className="flex items-center gap-2 text-[14px] text-white/90"><Ic.Check size={16} style={{ color: t.accent }} strokeWidth={2} />{p}</li>
                  ))}
                </ul>
                <Link to={`/vip/apply/${t.key}`} className={`mt-5 h-[50px] w-full flex items-center justify-center text-[15px] ${t.key === 'GOLD' ? 'ol-btn-gold' : 'ol-btn-silver'}`}>
                  신청하기
                </Link>
              </div>
            </article>
          ))}
          {/* 최상위 */}
          <article className="relative overflow-hidden rounded-[4px] aspect-[16/10] border border-[var(--ol-gold)]/40 bg-black">
            <BgVideo src="video/signature.mp4" poster="card-gold.jpg" className="absolute inset-0 w-full h-full" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-5">
              <p className="ol-eyebrow !text-[10.5px]">EXCLUSIVE · INVITATION ONLY</p>
              <p className="mt-2 ol-serif text-[27px] tracking-[.12em] ol-gold-text">BLACK SIGNATURE</p>
              <p className="text-[13px] text-white/70">골프 · 요트 · 별장까지 하나로 · 연 4억 2,000만 원</p>
              <Link to="/vip/apply/SIGNATURE" className="mt-4 self-start ol-link">초청 상담 신청 <Ic.Next size={14} /></Link>
            </div>
          </article>
        </div>
      </section>

      {/* 혜택 */}
      <section className="px-4 pt-12">
        <SectionTitle en="BENEFITS" ko="VIP 주요 혜택" />
        <div className="mt-5 grid grid-cols-4 gap-2">
          {BENEFITS.map(b => (
            <div key={b.t} className="flex flex-col items-center text-center">
              <img src={IMG(b.img)} alt="" loading="lazy" className="w-full aspect-square object-cover rounded-[4px] border border-[var(--ol-line2)]" />
              <p className="mt-2.5 text-[13px] font-semibold">{b.t}</p>
              <p className="mt-0.5 text-[11px] text-[var(--ol-mute)] leading-tight">{b.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 체험 흐름 */}
      <section className="px-4 pt-12">
        <SectionTitle en="HOW IT WORKS" ko="체험하기 이용 방법" />
        <ol className="mt-5 grid grid-cols-4 gap-2">
          {FLOW.map((f, i) => (
            <li key={f.t} className="flex flex-col items-center text-center">
              <span className="relative w-full">
                <img src={IMG(f.img)} alt="" loading="lazy" className="w-full aspect-[3/4] object-cover rounded-[4px] border border-[var(--ol-line2)]" />
                <span className="absolute left-1.5 top-1 ol-serif text-[15px] text-[var(--ol-gold)] drop-shadow-[0_1px_2px_rgba(0,0,0,.8)]">{String(i + 1).padStart(2, '0')}</span>
              </span>
              <p className="mt-2.5 text-[12.5px] font-semibold">{f.t}</p>
              <p className="text-[11px] text-[var(--ol-mute)]">{f.d}</p>
            </li>
          ))}
        </ol>
        <Link to="/partners" className="mt-3 h-[50px] w-full ol-btn-line text-[15px] flex items-center justify-center gap-1">제휴업체 둘러보기 <Ic.Next size={16} /></Link>
      </section>

      {/* 라이프스타일 */}
      <section className="pt-12">
        <div className="px-4"><SectionTitle en="LIFESTYLE COLLECTION" ko="프리미엄 제휴 혜택" /></div>
        <div className="mx-4 mt-5 relative aspect-[16/9] rounded-[4px] overflow-hidden shadow-[inset_0_0_0_1px_rgba(216,183,126,.22)]">
          <BgVideo src="video/experience.mp4" poster="yacht.jpg" className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-[10.5px] tracking-[.25em] text-[var(--ol-gold)]">MANWOL LIFESTYLE</p>
            <p className="mt-1 ol-serif-kr text-[18px] font-semibold">요트 · 골프 · 별장, 멤버의 시간</p>
          </div>
        </div>
        <div className="mt-3 px-4 scroll-px-4 flex gap-3 ol-scroll-x snap-x after:content-[''] after:w-px after:flex-shrink-0">
          {LIFESTYLE.map(l => (
            <Link to={`/vip/life/${l.key}`} key={l.name} className="snap-start relative w-[220px] h-[270px] flex-shrink-0 rounded-[4px] overflow-hidden border border-[var(--ol-line2)] ol-press-card">
              <img src={IMG(l.img)} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-[10.5px] tracking-[.25em] text-[var(--ol-gold)]">{l.en}</p>
                <p className="mt-1 ol-serif text-[21px] font-semibold tracking-[.06em]">{l.name}</p>
                <p className="mt-1 text-[12.5px] text-white/70">{l.d}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 등급 비교 */}
      <section className="px-4 pt-12">
        <SectionTitle en="COMPARE" ko="등급별 혜택 비교" />
        <div className="mt-5 ol-card overflow-hidden">
          <div className="grid grid-cols-[1.3fr_1fr_1fr_1fr] text-[12px] font-bold tracking-wider border-b border-[var(--ol-line2)]">
            <span className="px-3 py-3 text-[var(--ol-mute)]">혜택</span>
            <span className="py-3 text-center text-[var(--ol-gold)]">GOLD</span>
            <span className="py-3 text-center text-[#cfd3da]">BLACK</span>
            <span className="py-3 text-center ol-gold-text">SIGNATURE</span>
          </div>
          {COMPARE.map(r => (
            <div key={r[0]} className="grid grid-cols-[1.3fr_1fr_1fr_1fr] text-[12.5px] border-b border-[var(--ol-line2)] last:border-0">
              <span className="px-3 py-3 text-[var(--ol-sub)]">{r[0]}</span>
              {r.slice(1).map((v, i) => <span key={i} className={`py-3 text-center ${v === '—' ? 'text-[var(--ol-mute)]' : 'text-[var(--ol-text)]'}`}>{v}</span>)}
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--ol-mute)]">
          월 납입금은 제휴업장 이용을 위한 디파짓으로 적립되며 방문 시 이용대금으로 사용됩니다. 법인 고객은 업무 관련 이용에 한해 비용처리 증빙을 지원합니다.
        </p>
      </section>

      {/* 마무리 */}
      <section className="relative mt-12 h-[280px] overflow-hidden">
        <img src={IMG('silk-bottom.jpg')} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#09090b] via-[#09090b]/40 to-[#09090b]" />
        <div className="relative h-full flex flex-col items-center justify-center text-center px-6">
          <p className="ol-serif text-[12px] tracking-[.34em] text-[var(--ol-gold)]">MEMBERS ONLY</p>
          <p className="mt-3 ol-serif-kr text-[21px] font-semibold leading-snug">당신의 시간을<br />가장 품격 있게</p>
          <Link to="/vip/apply/GOLD" className="mt-6 h-[50px] px-10 ol-btn-gold text-[15px] flex items-center">멤버십 상담 신청</Link>
        </div>
      </section>
      <style>{'@keyframes olZoom{from{transform:scale(1.05)}to{transform:scale(1.14) translateX(-2%)}}'}</style>
    </div>
  );
}

const APPLY_TITLE: Record<string, { en: string; ko: string; desc: string }> = {
  GOLD: { en: 'GOLD MEMBERSHIP', ko: 'GOLD 멤버십 신청', desc: '월 500만 원 · 제휴업장 예약과 VIP 의전' },
  BLACK: { en: 'BLACK MEMBERSHIP', ko: 'BLACK 멤버십 신청', desc: '월 1,000만 원 · 최우선 예약과 전담 컨시어지' },
  SIGNATURE: { en: 'BLACK SIGNATURE', ko: '시그니처 초청 상담', desc: '골프 · 요트 · 별장 통합 멤버십' },
  TRIAL: { en: 'EXPERIENCE', ko: '멤버십 체험하기', desc: '제휴업장 한 곳을 먼저 경험해 보세요' },
};

export function VipApply() {
  const { tier = 'GOLD' } = useParams();
  const key = APPLY_TITLE[tier] ? tier : 'GOLD';
  const t = APPLY_TITLE[key];
  const { user } = useAuth();
  const [pick, setPick] = useState(key);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [memo, setMemo] = useState('');
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit() {
    setErr('');
    if (!name.trim()) { setErr('성함을 적어 주세요'); return; }
    if (!/^0\d{8,10}$/.test(phone.replace(/\D/g, ''))) { setErr('연락처를 확인해 주세요'); return; }
    if (!agree) { setErr('개인정보 수집·이용에 동의해 주세요'); return; }
    setBusy(true);
    try { await api.post('/membership/apply', { tier: pick, name, phone, company, memo }); setDone(true); }
    catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }

  if (done) {
    return (
      <div>
        <OlHeader back title="신청 완료" />
        <div className="px-6 pt-20 text-center ol-fade-in">
          <div className="mx-auto w-[84px] h-[84px] ol-tile-r border border-[var(--ol-gold)] flex items-center justify-center text-[var(--ol-gold)]"><Ic.Check size={40} strokeWidth={1.6} /></div>
          <h1 className="mt-7 ol-serif-kr text-[22px] font-semibold">신청이 접수되었습니다</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-[var(--ol-sub)]">전담 컨시어지가 영업일 기준 1일 안에<br />남겨주신 연락처로 연락드립니다.</p>
          <div className="mt-10 grid grid-cols-2 gap-2">
            <Link to="/partners" className="h-[50px] ol-btn-line text-[15px] flex items-center justify-center">제휴업체 보기</Link>
            <Link to="/" className="h-[50px] ol-btn-gold text-[15px] flex items-center justify-center">처음으로</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <OlHeader back title={t.ko} />
      <div className="px-5 pt-6 pb-10">
        <p className="ol-serif text-[12px] tracking-[.3em] text-[var(--ol-gold)]">{t.en}</p>
        <h1 className="mt-2 ol-serif-kr text-[23px] font-semibold">{t.ko}</h1>
        <p className="mt-1.5 text-[14px] text-[var(--ol-sub)]">{t.desc}</p>

        <div className="mt-6 grid grid-cols-4 gap-1.5">
          {(['TRIAL', 'GOLD', 'BLACK', 'SIGNATURE'] as const).map(k => (
            <button key={k} onClick={() => setPick(k)}
              className={`h-[44px] rounded-[4px] text-[12.5px] font-semibold border ${pick === k ? 'border-[var(--ol-gold)] text-[var(--ol-gold)] bg-[var(--ol-gold)]/10' : 'border-[var(--ol-line2)] text-[var(--ol-sub)]'}`}>
              {k === 'TRIAL' ? '체험' : k === 'SIGNATURE' ? '시그니처' : k}
            </button>
          ))}
        </div>

        <div className="mt-7 space-y-5">
          <Field label="성함"><input className="ol-input" value={name} onChange={e => setName(e.target.value)} placeholder="홍길동" maxLength={20} /></Field>
          <Field label="연락처"><input className="ol-input" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="010-0000-0000" maxLength={13} /></Field>
          <Field label="회사명 (선택)" hint="법인 증빙이 필요하면 적어 주세요"><input className="ol-input" value={company} onChange={e => setCompany(e.target.value)} placeholder="(주)만월" maxLength={40} /></Field>
          <Field label="요청 사항 (선택)"><textarea className="ol-input" rows={4} value={memo} onChange={e => setMemo(e.target.value)} placeholder="원하시는 지역, 방문 인원, 희망 일정 등을 남겨 주세요" maxLength={500} /></Field>
        </div>

        <button onClick={() => setAgree(a => !a)} className="mt-6 flex items-start gap-2.5 text-left">
          <span className={`mt-0.5 w-[20px] h-[20px] rounded-[4px] border flex-shrink-0 flex items-center justify-center ${agree ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : 'border-[var(--ol-line)]'}`}>{agree && <Ic.Check size={14} strokeWidth={2.6} />}</span>
          <span className="text-[13px] leading-relaxed text-[var(--ol-sub)]">상담을 위한 개인정보(성함·연락처·회사명) 수집·이용에 동의합니다. 상담 완료 후 1년간 보관됩니다.</span>
        </button>
        {!user && <p className="mt-4 text-[12.5px] text-[var(--ol-mute)]">로그인하고 신청하면 승인 즉시 마이페이지에 멤버십이 표시돼요. <Link to="/login" className="text-[var(--ol-gold)] underline underline-offset-2">로그인</Link></p>}
        {err && <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p>}
        <button disabled={busy} onClick={submit} className="mt-7 w-full h-[56px] ol-btn-gold text-[16px]">{busy ? '보내는 중…' : '신청하기'}</button>
      </div>
    </div>
  );
}

// ── 라이프스타일 매거진 상세(/vip/life/:key) — 아만 매거진 결: 큰 사진·얇은 세리프·드롭캡·인용·번호 목록 ──
const MAGAZINE: Record<string, {
  en: string; name: string; ko: string; issue: string; img: string; imgs: [string, string];
  lead: string; quote: string; body: string; items: [string, string][]; info: [string, string][];
}> = {
  golf: {
    en: 'GOLF & RESORT', name: 'PACIFIC LINKS', ko: '바다를 건너는 첫 번째 티샷', issue: 'ISSUE 01 · LIFESTYLE', img: 'golf.jpg', imgs: ['mag-golf-1.jpg', 'mag-golf-2.jpg'],
    lead: '해가 산 능선을 넘어오기 전, 이슬이 채 마르지 않은 페어웨이 위에 첫 번째 공을 올려 둡니다. 예약 대기도, 동반자 조율도 필요 없습니다. 만월연회 컨시어지가 원하시는 날짜와 티타임을 먼저 비워 둡니다.',
    quote: '“라운드는 18홀에서 끝나지만, 하루는 그보다 길게 이어집니다.”',
    body: '라운드가 끝나면 클럽하우스의 프라이빗 다이닝과 리조트 스위트가 기다립니다. 법인 고객을 위한 단체 라운드, 캐디·카트·의전 차량까지 한 번에 묶어 안내합니다.',
    items: [['회원제 티타임', '주말 오전 우선 배정'], ['동반 라운드', '거래처 접대 4인·8인 구성'], ['리조트 스테이', '라운드 다음 날까지 스위트 예약'], ['의전 차량', '서울 출발부터 귀가까지']],
    info: [['이용 등급', 'BLACK · SIGNATURE'], ['예약', '희망일 7일 전까지'], ['지역', '제주 · 남해 · 경기 동부']],
  },
  yacht: {
    en: 'YACHT & PARTY', name: 'THE YACHT', ko: '한강 위, 해 질 녘의 파티', issue: 'ISSUE 02 · LIFESTYLE', img: 'yacht.jpg', imgs: ['mag-yacht-1.jpg', 'mag-yacht-2.jpg'],
    lead: '노을이 강물 위로 번지는 시간, 선착장에서 기다리던 요트가 천천히 물살을 가릅니다. 셰프의 코스와 샴페인, 음악까지 오늘 저녁을 위한 모든 준비가 끝나 있습니다.',
    quote: '“도시의 불빛을 가장 멀리서, 가장 가까이 보는 방법.”',
    body: '소규모 프라이빗 디너부터 30인 규모의 기업 행사까지, 인원과 목적에 맞는 요트와 케이터링을 골라 드립니다. 승선부터 하선까지 전담 호스트가 함께합니다.',
    items: [['선셋 크루즈', '90분 · 최대 12인'], ['기업 행사', '30인 · 케이터링·음향 포함'], ['프러포즈', '플라워·연주 연출'], ['애프터 파티', '하선 후 제휴 라운지 연결']],
    info: [['이용 등급', 'GOLD 이상'], ['예약', '희망일 3일 전까지'], ['선착장', '반포 · 여의도 · 잠실']],
  },
  villa: {
    en: 'PRIVATE VILLA', name: 'MOZAIQ', ko: '일 년에 서른 밤, 나만의 집', issue: 'ISSUE 03 · LIFESTYLE', img: 'villa.jpg', imgs: ['mag-villa-1.jpg', 'mag-villa-2.jpg'],
    lead: '숲으로 열린 통창과 조용히 데워진 수영장, 문을 열면 바로 쉴 수 있게 준비된 방. 회원제 별장 MOZAIQ는 연 30박을 원하실 때 나누어 머무를 수 있습니다.',
    quote: '“호텔이 아닌, 돌아올 수 있는 집.”',
    body: '머무시는 동안 전담 컨시어지가 장보기, 셰프 출장, 주변 골프·요트 일정까지 이어서 챙깁니다. 가족 휴가와 임원 워크숍 모두 가능합니다.',
    items: [['연 30박', '날짜를 나누어 이용'], ['프라이빗 셰프', '저녁 코스 출장'], ['웰니스', '스파·요가 세션 예약'], ['워크숍', '임원 10인 회의실 구성']],
    info: [['이용 등급', 'SIGNATURE'], ['예약', '희망일 14일 전까지'], ['위치', '가평 · 양평 · 제주']],
  },
};

export function VipLife() {
  const { key = 'golf' } = useParams();
  const m = MAGAZINE[key] ?? MAGAZINE.golf;
  const others = LIFESTYLE.filter(l => l.key !== key);
  return (
    <div className="pb-10">
      <OlHeader back title={m.name} />
      {/* 표지 */}
      <section className="relative h-[78vh] min-h-[520px] max-h-[720px] overflow-hidden">
        <img src={IMG(m.img)} alt="" className="absolute inset-0 w-full h-full object-cover ol-mag-zoom" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-black/25 to-black/30" />
        <div className="absolute inset-x-0 bottom-0 px-6 pb-9">
          <p className="ol-eyebrow !text-[10.5px]">{m.issue}</p>
          <h1 className="mt-4 ol-serif text-[40px] leading-[1.05] tracking-[.08em]">{m.name}</h1>
          <p className="mt-3 ol-serif-kr text-[17px] text-white/85">{m.ko}</p>
          <p className="mt-5 text-[10.5px] tracking-[.3em] text-white/50">{m.en}</p>
        </div>
      </section>

      {/* 본문 */}
      <article className="px-6">
        <p className="pt-10 text-[15.5px] leading-[1.95] text-white/85 ol-dropcap">{m.lead}</p>
        <figure className="mt-10 -mx-6">
          <img src={IMG(m.imgs[0])} alt="" className="w-full aspect-[4/5] object-cover" loading="lazy" />
        </figure>
        <blockquote className="my-12 text-center">
          <span className="block mx-auto w-8 h-px bg-[var(--ol-gold)]/60" />
          <p className="mt-6 ol-serif-kr text-[21px] leading-[1.6] text-[var(--ol-gold)]">{m.quote}</p>
          <span className="mt-6 block mx-auto w-8 h-px bg-[var(--ol-gold)]/60" />
        </blockquote>
        <p className="text-[15px] leading-[1.95] text-white/75">{m.body}</p>
        <figure className="mt-10 grid grid-cols-[1fr_1.2fr] gap-3 items-end">
          <figcaption className="pb-1 text-[11px] leading-relaxed tracking-[.08em] text-[var(--ol-mute)]">
            <span className="ol-eyebrow !text-[10px] block mb-2">PHOTOGRAPH</span>MANWOL<br />{m.en}
          </figcaption>
          <img src={IMG(m.imgs[1])} alt="" className="w-full aspect-[3/4] object-cover" loading="lazy" />
        </figure>

        <section className="mt-14">
          <p className="ol-eyebrow">THE EXPERIENCE</p>
          <ol className="mt-5 ol-list">
            {m.items.map(([t, d], i) => (
              <li key={t} className="py-4 flex items-baseline gap-5">
                <span className="ol-serif text-[22px] text-[var(--ol-gold)] w-7">{String(i + 1).padStart(2, '0')}</span>
                <span className="flex-1"><span className="block ol-serif-kr text-[16px]">{t}</span><span className="block mt-0.5 text-[12.5px] text-[var(--ol-mute)]">{d}</span></span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12">
          <p className="ol-eyebrow">INFORMATION</p>
          <dl className="mt-4 ol-list text-[14px]">
            {m.info.map(([k, v]) => (
              <div key={k} className="py-3.5 flex justify-between gap-4"><dt className="text-[var(--ol-mute)]">{k}</dt><dd className="text-right">{v}</dd></div>
            ))}
          </dl>
        </section>

        <div className="mt-10 grid grid-cols-2 gap-2.5">
          <Link to="/" className="h-[52px] ol-btn-line text-[15px] flex items-center justify-center">멤버십 보기</Link>
          <Link to="/vip/apply/GOLD" className="h-[52px] ol-btn-gold text-[15px] flex items-center justify-center">상담 신청</Link>
        </div>
      </article>

      {/* 다음 이야기 */}
      <section className="mt-16 px-6">
        <p className="ol-eyebrow">MORE STORIES</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {others.map(o => (
            <Link key={o.key} to={`/vip/life/${o.key}`} className="block ol-press-card">
              <img src={IMG(o.img)} alt="" className="w-full aspect-[4/5] object-cover rounded-[4px]" loading="lazy" />
              <p className="mt-3 text-[10px] tracking-[.25em] text-[var(--ol-gold)]">{o.en}</p>
              <p className="mt-1 ol-serif text-[17px] tracking-[.06em]">{o.name}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
