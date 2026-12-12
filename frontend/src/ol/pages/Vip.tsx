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
  { icon: Ic.Calendar, t: '업장 예약', d: '제휴업장 예약 대행' },
  { icon: Ic.Tuxedo, t: 'VIP 의전', d: '도착부터 귀가까지' },
  { icon: Ic.Headset, t: '전담 컨시어지', d: '1:1 전담 매니저' },
  { icon: Ic.DocCheck, t: '법인 증빙 지원', d: '이용내역 정리' },
];

const FLOW = [
  { icon: Ic.Tap, t: '체험하기', d: '클릭' },
  { icon: Ic.Store, t: '업장 선택', d: '제휴업체' },
  { icon: Ic.Calendar, t: '예약 요청', d: '부장 연결' },
  { icon: Ic.Handshake, t: '업장 이용', d: '의전 · 이용' },
];

const LIFESTYLE = [
  { img: 'golf.jpg', en: 'GOLF & RESORT', name: 'PACIFIC LINKS', d: '회원제 골프장 · 리조트 예약 대행' },
  { img: 'yacht.jpg', en: 'YACHT & PARTY', name: 'THE YACHT', d: '한강 프라이빗 요트 · 기업 행사' },
  { img: 'villa.jpg', en: 'PRIVATE VILLA', name: 'MOZAIQ', d: '회원제 별장 연 30박 · 컨시어지' },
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
          <div className="mt-7 flex gap-2.5">
            <Link to="/vip/apply/TRIAL" className="h-[48px] px-6 ol-btn-gold text-[15px] flex items-center">체험하기</Link>
            <a href="#tiers" className="h-[48px] px-5 ol-btn-line text-[15px] flex items-center gap-1">멤버십 안내 <Ic.Next size={16} /></a>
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
              <span className="w-[58px] h-[58px] ol-tile-r border border-[var(--ol-line)] bg-[#121215] flex items-center justify-center text-[var(--ol-gold)]"><b.icon size={26} /></span>
              <p className="mt-2 text-[13px] font-semibold">{b.t}</p>
              <p className="mt-0.5 text-[11px] text-[var(--ol-mute)] leading-tight">{b.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 체험 흐름 */}
      <section className="px-4 pt-12">
        <SectionTitle en="HOW IT WORKS" ko="체험하기 이용 방법" />
        <div className="mt-5 ol-card-gold px-3 py-5 flex items-start justify-between">
          {FLOW.map((f, i) => (
            <div key={f.t} className="flex items-start">
              <div className="w-[64px] flex flex-col items-center text-center">
                <span className="w-[46px] h-[46px] ol-tile-r bg-[var(--ol-gold)]/10 border border-[var(--ol-gold)]/40 flex items-center justify-center text-[var(--ol-gold)]"><f.icon size={22} /></span>
                <p className="mt-2 text-[12.5px] font-semibold">{f.t}</p>
                <p className="text-[11px] text-[var(--ol-mute)]">{f.d}</p>
              </div>
              {i < FLOW.length - 1 && <Ic.Next size={14} className="mt-4 text-[var(--ol-gold)]/60" />}
            </div>
          ))}
        </div>
        <Link to="/partners" className="mt-3 h-[50px] w-full ol-btn-line text-[15px] flex items-center justify-center gap-1">제휴업체 둘러보기 <Ic.Next size={16} /></Link>
      </section>

      {/* 라이프스타일 */}
      <section className="pt-12">
        <div className="px-4"><SectionTitle en="LIFESTYLE COLLECTION" ko="프리미엄 제휴 혜택" /></div>
        <div className="mx-4 mt-5 relative aspect-[16/9] rounded-[4px] overflow-hidden shadow-[inset_0_0_0_1px_rgba(216,183,126,.22)]">
          <BgVideo src="video/experience.mp4" poster="yacht.jpg" className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="text-[10.5px] tracking-[.25em] text-[var(--ol-gold)]">ONE LINE LIFESTYLE</p>
            <p className="mt-1 ol-serif-kr text-[18px] font-semibold">요트 · 골프 · 별장, 멤버의 시간</p>
          </div>
        </div>
        <div className="mt-3 px-4 flex gap-3 ol-scroll-x snap-x">
          {LIFESTYLE.map(l => (
            <article key={l.name} className="snap-start relative w-[220px] h-[270px] flex-shrink-0 rounded-[4px] overflow-hidden border border-[var(--ol-line2)]">
              <img src={IMG(l.img)} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <p className="text-[10.5px] tracking-[.25em] text-[var(--ol-gold)]">{l.en}</p>
                <p className="mt-1 ol-serif text-[21px] font-semibold tracking-[.06em]">{l.name}</p>
                <p className="mt-1 text-[12.5px] text-white/70">{l.d}</p>
              </div>
            </article>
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
          <Field label="회사명 (선택)" hint="법인 증빙이 필요하면 적어 주세요"><input className="ol-input" value={company} onChange={e => setCompany(e.target.value)} placeholder="(주)원라인" maxLength={40} /></Field>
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
