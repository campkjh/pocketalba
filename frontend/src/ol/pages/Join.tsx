// 로그인 · 회원가입(개인: 성인인증 › 간편가입 › 완료 / 사업자: 계정생성 › 사업자등록증 › 완료)
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import { toast } from '../../lib/toast';
import { linkGuardOn, OUT_MSG } from '../linkGuard';
import * as Ic from '../icons';
import { ageOf, BgVideo, errMsg, Field, IMG, OlHeader, PwInput, Steps } from '../ui';

const idOk = (v: string) => /^[a-z0-9_]{4,20}$/.test(v);

// 로그인 = 밤의천하 표지(세로 영상 전면) + 아래 밑줄 입력칸 · 금 단추 · 카카오
function FullScreen({ children }: { children: ReactNode }) {
  return <div className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-[60] bg-[#050506] overflow-y-auto overscroll-contain">{children}</div>;
}

function TopBar() {
  const nav = useNavigate();
  return (
    <div className="absolute inset-x-0 top-0 z-10 h-[60px] px-5 pt-[env(safe-area-inset-top)] flex items-center justify-between">
      <Link to="/" className="ol-serif-kr font-semibold text-[16px] tracking-[.2em] text-white/90">밤의천하</Link>
      <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/'))} aria-label="닫기" className="-mr-2 w-10 h-10 flex items-center justify-center text-white/85">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
      </button>
    </div>
  );
}

export function Login() {
  const { login, refresh } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [kakaoOn, setKakaoOn] = useState<boolean | null>(null);
  const next = (loc.state as { from?: string } | null)?.from || '/my';

  // 카카오에서 돌아옴: ?token= 저장 후 주소에서 바로 지움 · ?kakao=fail 안내
  useEffect(() => {
    const q = new URLSearchParams(loc.search);
    const t = q.get('token');
    if (t) {
      localStorage.setItem('token', t);
      window.history.replaceState(null, '', '/login');
      refresh().then(() => nav('/my', { replace: true }));
      return;
    }
    const k = q.get('kakao');
    if (k) { setErr(k === 'blocked' ? '이용이 정지된 계정이에요' : k === 'off' ? '카카오 로그인은 연결 준비 중이에요' : '카카오 로그인에 실패했어요. 다시 시도해 주세요'); window.history.replaceState(null, '', '/login'); }
    api.get('/auth/kakao/config').then(r => setKakaoOn(!!r.data?.enabled)).catch(() => setKakaoOn(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function go() {
    setErr('');
    if (!id.trim() || !pw) { setErr('아이디와 비밀번호를 적어 주세요'); return; }
    setBusy(true);
    try { await login(id.trim(), pw); nav(next, { replace: true }); }
    catch (e) { setErr(errMsg(e, '아이디 또는 비밀번호를 확인해 주세요')); }
    finally { setBusy(false); }
  }
  function kakao() {
    if (kakaoOn === false) { toast.info('카카오 로그인은 연결 준비 중이에요. 아이디로 로그인해 주세요'); return; }
    // 원라인 앱 안 = 카카오 로그인은 카카오(앱 밖)로 빠짐 → 막음(원라인 계정은 들어올 때 저절로 로그인)
    if (linkGuardOn()) { toast.info(OUT_MSG); return; }
    window.location.href = '/api/auth/kakao/start';
  }
  return (
    <FullScreen>
      <TopBar />
      {/* 한 화면에 딱 맞춤(261214 '높이가 너무 높아 스크롤 생김'): 표지는 남는 높이만 차지, 아래 입력 칸은 제 크기 */}
      <div className="min-h-[100svh] flex flex-col">
      {/* 표지 */}
      <section className="relative flex-1 min-h-[230px] overflow-hidden">
        <BgVideo src="video/login.mp4" poster="login-moon.jpg" className="absolute inset-0 w-full h-full object-[60%_20%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-[#050506]" />
        <div className="absolute inset-x-0 bottom-0 pb-4 text-center ol-fade-in">
          <h1 className="ol-serif-kr text-[44px] leading-none tracking-[.22em] pl-[.22em] ol-gold-text">夜之天下</h1>
          <div className="mt-4 flex items-center justify-center gap-4">
            <span className="w-12 h-px bg-white/45" />
            <span className="ol-serif-kr text-[16px] tracking-[.4em] pl-[.4em] text-[var(--ol-gold)]">밤의천하</span>
            <span className="w-12 h-px bg-white/45" />
          </div>
          <p className="mt-5 ol-serif-kr text-[17px] tracking-[.08em] text-white/85">당신의 특별한 하루를.</p>
        </div>
      </section>

      {/* 입력 */}
      <section className="flex-shrink-0 px-7 pt-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="space-y-2">
          <input className="ol-input" value={id} onChange={e => setId(e.target.value)} placeholder="아이디" autoCapitalize="none" autoComplete="username" />
          <PwInput value={pw} onChange={e => setPw(e.target.value)} onEnter={go} placeholder="비밀번호" autoComplete="current-password" />
        </div>
        {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
        <button disabled={busy} onClick={go} className="mt-5 w-full h-[50px] ol-btn-gold text-[16px]">{busy ? '로그인 중…' : '로그인'}</button>
        <button onClick={kakao} className="mt-2 w-full h-[50px] bg-[#FEE500] text-[rgba(0,0,0,.85)] text-[15.5px] font-semibold flex items-center justify-center gap-2 active:brightness-95">
          <Ic.Kakao size={20} className="text-black" />카카오로 시작하기
        </button>
        <div className="mt-5 flex items-center justify-center gap-5 text-[13px] text-[var(--ol-sub)]">
          <span>아직 회원이 아니신가요?</span><Link to="/join" className="ol-link">회원가입</Link>
        </div>
      </section>
      </div>
    </FullScreen>
  );
}

// 회원가입 고르기 = 위아래 반씩(개인 / 사업자) 영상 단추
export function JoinChoice() {
  const half = [
    { to: '/join/user', video: 'video/join-user.mp4', poster: 'join-user.jpg', en: 'PERSONAL MEMBER', ko: '개인회원', d: '멤버십 · 업장 예약 · 커뮤니티' },
    { to: '/join/business', video: 'video/join-biz.mp4', poster: 'join-biz.jpg', en: 'BUSINESS PARTNER', ko: '사업자회원', d: '업장 등록 · 제휴 · 부장 공고' },
  ];
  return (
    <FullScreen>
      <TopBar />
      <div className="h-[100svh] min-h-[560px] flex flex-col">
        {half.map((h, i) => (
          <Link key={h.to} to={h.to} className={`group relative flex-1 overflow-hidden ${i === 0 ? 'border-b border-[var(--ol-gold)]/35' : ''}`}>
            <BgVideo src={h.video} poster={h.poster} className="absolute inset-0 w-full h-full transition-transform duration-[1.2s] group-active:scale-[1.03]" />
            <div className={`absolute inset-0 ${i === 0 ? 'bg-gradient-to-b from-black/55 via-black/25 to-black/70' : 'bg-gradient-to-b from-black/60 via-black/25 to-black/75'}`} />
            <div className={`relative h-full flex flex-col items-center justify-center text-center px-6 ${i === 0 ? 'pt-10' : 'pb-10'}`}>
              <p className="ol-eyebrow !text-[10.5px]">{h.en}</p>
              <p className="mt-3 ol-serif-kr text-[34px] tracking-[.12em] pl-[.12em]">{h.ko}</p>
              <p className="mt-2 text-[13px] text-white/70">{h.d}</p>
              <span className="mt-6 ol-link text-[14px]">가입하기 <Ic.Next size={14} /></span>
            </div>
          </Link>
        ))}
      </div>
      <p className="absolute inset-x-0 bottom-[calc(18px+env(safe-area-inset-bottom))] text-center text-[13px] text-white/70">
        이미 회원이신가요? <Link to="/login" className="ol-link">로그인</Link>
      </p>
    </FullScreen>
  );
}

export function JoinUser() {
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [y, setY] = useState(''); const [m, setM] = useState(''); const [d, setD] = useState('');
  const [agree, setAgree] = useState(false);
  const [f, setF] = useState({ loginId: '', password: '', confirmPassword: '', nickname: '', phone: '' });
  const [idState, setIdState] = useState<'' | 'ok' | 'bad'>('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const birth = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;

  function adultNext() {
    setErr('');
    if (!/^\d{4}$/.test(y) || !m || !d) { setErr('생년월일을 모두 적어 주세요'); return; }
    if (ageOf(birth) < 19) { setErr('만 19세 이상만 가입할 수 있어요'); return; }
    if (!agree) { setErr('만 19세 이상 확인과 약관에 동의해 주세요'); return; }
    setStep(1);
  }
  async function checkId() {
    const v = f.loginId.trim().toLowerCase();
    if (!idOk(v)) { setIdState('bad'); return; }
    const r = await api.get(`/auth/id-check?id=${encodeURIComponent(v)}`).catch(() => null);
    setIdState(r?.data?.ok ? 'ok' : 'bad');
  }
  async function submit() {
    setErr(''); setBusy(true);
    try {
      const r = await api.post('/auth/join/user', { ...f, loginId: f.loginId.trim().toLowerCase(), birthDate: birth, agreeAdult: true });
      localStorage.setItem('token', r.data.token);
      await refresh();
      setStep(2);
    } catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));

  return (
    <div>
      <OlHeader back title="개인회원 가입" />
      <div className="px-5 pt-6 pb-12">
        <Steps steps={['성인인증', '간편가입', '가입완료']} at={step} />
        {step === 0 && (
          <div className="mt-8 ol-fade-in">
            <div className="ol-card-gold p-5 flex items-center gap-4">
              <span className="w-[56px] h-[56px] ol-tile-r border border-[var(--ol-gold)] flex items-center justify-center ol-serif text-[19px] font-bold text-[var(--ol-gold)] flex-shrink-0">19+</span>
              <p className="text-[14px] leading-relaxed text-[var(--ol-sub)]"><b className="text-[var(--ol-text)]">만 19세 이상</b>만 이용하실 수 있습니다.<br />생년월일로 나이를 확인해요.</p>
            </div>
            <p className="mt-7 text-[13px] font-semibold text-[var(--ol-sub)]">생년월일</p>
            <div className="mt-2 grid grid-cols-[1.4fr_1fr_1fr] gap-2">
              <input className="ol-input text-center" inputMode="numeric" maxLength={4} placeholder="YYYY" value={y} onChange={e => setY(e.target.value.replace(/\D/g, ''))} />
              <input className="ol-input text-center" inputMode="numeric" maxLength={2} placeholder="MM" value={m} onChange={e => setM(e.target.value.replace(/\D/g, ''))} />
              <input className="ol-input text-center" inputMode="numeric" maxLength={2} placeholder="DD" value={d} onChange={e => setD(e.target.value.replace(/\D/g, ''))} />
            </div>
            <button onClick={() => setAgree(a => !a)} className="mt-5 flex items-start gap-2.5 text-left">
              <span className={`mt-0.5 w-[22px] h-[22px] rounded-[4px] border flex-shrink-0 flex items-center justify-center ${agree ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : 'border-[var(--ol-line)]'}`}>{agree && <Ic.Check size={15} strokeWidth={2.6} />}</span>
              <span className="text-[13.5px] leading-relaxed text-[var(--ol-sub)]">본인은 만 19세 이상이며, 이용약관 및 개인정보 처리방침에 동의합니다.</span>
            </button>
            {err && <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p>}
            <button onClick={adultNext} className="mt-7 w-full h-[56px] ol-btn-gold text-[16px]">다음</button>
          </div>
        )}
        {step === 1 && (
          <div className="mt-8 ol-fade-in">
            <button onClick={() => toast.info('카카오 간편가입은 연결 준비 중이에요. 아이디로 가입해 주세요')} className="w-full h-[54px] rounded-[4px] bg-[#FEE500] text-[#191600] font-bold text-[15.5px] flex items-center justify-center gap-2"><Ic.Kakao size={20} />카카오로 간편가입</button>
            <div className="my-6 flex items-center gap-3 text-[12px] text-[var(--ol-mute)]"><span className="flex-1 h-px bg-[var(--ol-line2)]" />또는 아이디로 가입<span className="flex-1 h-px bg-[var(--ol-line2)]" /></div>
            <div className="space-y-4">
              <Field label="아이디" hint={idState === 'ok' ? '쓸 수 있는 아이디예요' : idState === 'bad' ? '영문 소문자·숫자·_ 4~20자, 다른 사람이 쓰지 않는 아이디' : '영문 소문자·숫자·_ 4~20자'}>
                <input className="ol-input" value={f.loginId} onChange={e => { set('loginId')(e); setIdState(''); }} onBlur={checkId} autoCapitalize="none" placeholder="아이디" />
              </Field>
              <Field label="비밀번호"><PwInput value={f.password} onChange={set('password')} placeholder="6자 이상" autoComplete="new-password" /></Field>
              <Field label="비밀번호 확인"><PwInput value={f.confirmPassword} onChange={set('confirmPassword')} placeholder="한 번 더" autoComplete="new-password" /></Field>
              <Field label="닉네임 (선택)"><input className="ol-input" value={f.nickname} onChange={set('nickname')} maxLength={20} placeholder="커뮤니티에 보이는 이름" /></Field>
              <Field label="휴대폰 번호 (선택)" hint="멤버십 상담 연락에 써요"><input className="ol-input" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={13} placeholder="010-0000-0000" /></Field>
            </div>
            {err && <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p>}
            <button disabled={busy} onClick={submit} className="mt-7 w-full h-[56px] ol-btn-gold text-[16px]">{busy ? '가입 중…' : '가입하기'}</button>
          </div>
        )}
        {step === 2 && <JoinDone onGo={() => nav('/', { replace: true })} text="밤의천하 회원이 되신 것을 환영합니다" />}
      </div>
    </div>
  );
}

function JoinDone({ onGo, text, sub }: { onGo: () => void; text: string; sub?: string }) {
  return (
    <div className="mt-14 text-center ol-fade-in">
      <div className="mx-auto w-[88px] h-[88px] ol-tile-r border border-[var(--ol-gold)] flex items-center justify-center text-[var(--ol-gold)]"><Ic.Check size={42} strokeWidth={1.5} /></div>
      <h2 className="mt-7 ol-serif-kr text-[21px] font-semibold">가입이 완료되었습니다</h2>
      <p className="mt-2 text-[14px] text-[var(--ol-sub)]">{text}</p>
      {sub && <p className="mt-1 text-[13px] text-[var(--ol-mute)]">{sub}</p>}
      <button onClick={onGo} className="mt-10 w-full h-[56px] ol-btn-gold text-[16px]">시작하기</button>
    </div>
  );
}

export function JoinBusiness() {
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ loginId: '', password: '', confirmPassword: '', managerName: '', phone: '', businessName: '' });
  const [adult, setAdult] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));

  async function next() {
    setErr('');
    const id = f.loginId.trim().toLowerCase();
    if (!idOk(id)) { setErr('아이디는 영문 소문자·숫자·_ 4~20자로 만들어 주세요'); return; }
    if (f.password.length < 6) { setErr('비밀번호는 6자 이상이에요'); return; }
    if (f.password !== f.confirmPassword) { setErr('비밀번호가 서로 달라요'); return; }
    if (!f.managerName.trim()) { setErr('담당자명을 적어 주세요'); return; }
    if (!/^0\d{8,10}$/.test(f.phone.replace(/\D/g, ''))) { setErr('연락처를 확인해 주세요'); return; }
    if (!adult) { setErr('만 19세 이상 확인에 동의해 주세요'); return; }
    const r = await api.get(`/auth/id-check?id=${encodeURIComponent(id)}`).catch(() => null);
    if (!r?.data?.ok) { setErr(r?.data?.reason || '이미 쓰는 아이디예요'); return; }
    setStep(1);
  }
  async function submit() {
    setErr('');
    if (file && file.size > 10 * 1024 * 1024) { setErr('파일은 10MB 이하로 올려 주세요'); return; }
    if (file && !file.type.startsWith('image/')) { setErr('사업자등록증은 사진(JPG·PNG)으로 올려 주세요'); return; }
    setBusy(true);
    try {
      // 가입(토큰 받기) → 그 토큰으로 등록증 사진 올림
      const r = await api.post('/auth/join/business', { ...f, loginId: f.loginId.trim().toLowerCase() });
      localStorage.setItem('token', r.data.token);
      if (file) {
        try {
          const fd = new FormData(); fd.append('image', file);
          const up = await api.post('/community/upload', fd);
          await api.post('/auth/business-license', { licenseUrl: up.data.url });
        } catch { toast.info('등록증 사진은 나중에 다시 올려 주세요'); }
      }
      await refresh();
      setStep(2);
    } catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <OlHeader back title="사업자회원 가입" />
      <div className="px-5 pt-6 pb-12">
        <Steps steps={['계정생성', '사업자등록증', '가입완료']} at={step} />
        {step === 0 && (
          <div className="mt-8 space-y-4 ol-fade-in">
            <Field label="아이디"><input className="ol-input" value={f.loginId} onChange={set('loginId')} autoCapitalize="none" placeholder="영문 소문자·숫자 4~20자" /></Field>
            <Field label="비밀번호"><PwInput value={f.password} onChange={set('password')} placeholder="6자 이상" autoComplete="new-password" /></Field>
            <Field label="비밀번호 확인"><PwInput value={f.confirmPassword} onChange={set('confirmPassword')} placeholder="한 번 더" autoComplete="new-password" /></Field>
            <Field label="담당자명"><input className="ol-input" value={f.managerName} onChange={set('managerName')} maxLength={20} placeholder="홍길동" /></Field>
            <Field label="연락처"><input className="ol-input" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={13} placeholder="010-0000-0000" /></Field>
            <Field label="업장명 (선택)"><input className="ol-input" value={f.businessName} onChange={set('businessName')} maxLength={40} placeholder="업장 또는 상호" /></Field>
            <button onClick={() => setAdult(a => !a)} className="flex items-start gap-2.5 text-left">
              <span className={`mt-0.5 w-[22px] h-[22px] rounded-[4px] border flex-shrink-0 flex items-center justify-center ${adult ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : 'border-[var(--ol-line)]'}`}>{adult && <Ic.Check size={15} strokeWidth={2.6} />}</span>
              <span className="text-[13.5px] leading-relaxed text-[var(--ol-sub)]">만 19세 이상이며, 이용약관·개인정보 처리방침·광고 운영 정책에 동의합니다.</span>
            </button>
            {err && <p className="text-[13px] text-[#ff8a7a]">{err}</p>}
            <button onClick={next} className="mt-3 w-full h-[56px] ol-btn-gold text-[16px]">다음</button>
          </div>
        )}
        {step === 1 && (
          <div className="mt-8 ol-fade-in">
            <p className="text-[14px] font-semibold">사업자등록증 이미지 첨부</p>
            <p className="mt-1 text-[12.5px] text-[var(--ol-mute)]">JPG, PNG · 최대 10MB · 확인 후 제휴 업장으로 승인돼요</p>
            <label className="mt-4 h-[190px] rounded-[4px] border border-dashed border-[var(--ol-line)] bg-[#111114] flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden">
              {file ? (
                file.type.startsWith('image/') ? <img src={URL.createObjectURL(file)} alt="사업자등록증 미리보기" className="h-full w-full object-contain" /> : <span className="text-[14px]">{file.name}</span>
              ) : (
                <>
                  <span className="w-[52px] h-[52px] ol-tile-r border border-[var(--ol-gold)]/50 flex items-center justify-center text-[var(--ol-gold)]"><Ic.Upload size={24} /></span>
                  <span className="text-[14px] text-[var(--ol-gold)] font-semibold">파일 선택</span>
                </>
              )}
              <input type="file" accept="image/jpeg,image/png" className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <p className="mt-3 text-[12.5px] text-[var(--ol-mute)]">부장 개인으로 활동하시면 건너뛰어도 돼요. 업장 등록 때 다시 받아요.</p>
            {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
            <div className="mt-7 grid grid-cols-2 gap-2">
              <button onClick={() => setStep(0)} className="h-[56px] ol-btn-line text-[15px]">이전</button>
              <button disabled={busy} onClick={submit} className="h-[56px] ol-btn-gold text-[16px]">{busy ? '신청 중…' : '가입 신청'}</button>
            </div>
          </div>
        )}
        {step === 2 && <JoinDone onGo={() => nav('/my', { replace: true })} text="사업자회원으로 가입되었어요" sub="마이페이지에서 공고를 등록하고 알을 구매해 보세요" />}
      </div>
    </div>
  );
}
