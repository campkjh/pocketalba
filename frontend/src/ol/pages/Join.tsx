// 로그인 · 회원가입(개인: 성인인증 › 간편가입 › 완료 / 사업자: 계정생성 › 사업자등록증 › 완료)
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import { toast } from '../../lib/toast';
import * as Ic from '../icons';
import { ageOf, errMsg, Field, IMG, OlHeader, Steps } from '../ui';

function Moon({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-[calc(100vh-60px)] overflow-hidden">
      <img src={IMG('moon.jpg')} alt="" className="absolute inset-x-0 top-0 w-full h-[360px] object-cover opacity-55" onError={e => (e.currentTarget.style.display = 'none')} />
      <div className="absolute inset-x-0 top-0 h-[360px] bg-gradient-to-b from-transparent via-[#09090b]/60 to-[#09090b]" />
      <div className="relative">{children}</div>
    </div>
  );
}

const idOk = (v: string) => /^[a-z0-9_]{4,20}$/.test(v);

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function go() {
    setErr('');
    if (!id.trim() || !pw) { setErr('아이디와 비밀번호를 적어 주세요'); return; }
    setBusy(true);
    try { await login(id.trim(), pw); nav((loc.state as { from?: string } | null)?.from || '/my', { replace: true }); }
    catch (e) { setErr(errMsg(e, '아이디 또는 비밀번호를 확인해 주세요')); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <OlHeader back title="로그인" />
      <Moon>
        <div className="px-6 pt-20 pb-10">
          <p className="text-center ol-serif text-[30px] font-semibold tracking-[.3em] ol-gold-text">ONE LINE</p>
          <p className="text-center text-[11px] tracking-[.4em] text-[var(--ol-gold)]/80 mt-1">PRIVATE MEMBERSHIP</p>
          <div className="mt-12 space-y-3">
            <input className="ol-input" value={id} onChange={e => setId(e.target.value)} placeholder="아이디" autoCapitalize="none" autoComplete="username" />
            <input className="ol-input" type="password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && go()} placeholder="비밀번호" autoComplete="current-password" />
          </div>
          {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
          <button disabled={busy} onClick={go} className="mt-6 w-full h-[56px] ol-btn-gold text-[16px]">{busy ? '로그인 중…' : '로그인'}</button>
          <div className="mt-6 flex items-center justify-center gap-3 text-[13.5px] text-[var(--ol-sub)]">
            <span>아직 회원이 아니신가요?</span><Link to="/join" className="text-[var(--ol-gold)] font-semibold">회원가입</Link>
          </div>
        </div>
      </Moon>
    </div>
  );
}

export function JoinChoice() {
  return (
    <div>
      <OlHeader back title="회원가입" />
      <Moon>
        <div className="px-6 pt-16 pb-10">
          <p className="text-center ol-serif text-[13px] tracking-[.34em] text-[var(--ol-gold)]">JOIN THE MEMBERSHIP</p>
          <h1 className="mt-3 text-center ol-serif-kr text-[24px] font-semibold">회원가입</h1>
          <p className="mt-2 text-center text-[13.5px] text-[var(--ol-sub)]">가입 유형을 선택해 주세요</p>
          <div className="mt-10 space-y-3">
            {([
              ['/join/user', Ic.User2, '개인회원', '고객 서비스 이용 · 멤버십 · 커뮤니티'],
              ['/join/business', Ic.Building, '사업자회원', '업장 등록 및 제휴 · 부장 공고'],
            ] as const).map(([to, Icon, t, d]) => (
              <Link key={to} to={to} className="ol-card-gold px-5 py-5 flex items-center gap-4 active:scale-[.99] transition">
                <span className="w-[54px] h-[54px] rounded-full border border-[var(--ol-gold)]/50 flex items-center justify-center text-[var(--ol-gold)]"><Icon size={26} /></span>
                <div className="flex-1"><p className="ol-serif-kr text-[18px] font-semibold">{t}</p><p className="mt-0.5 text-[13px] text-[var(--ol-sub)]">{d}</p></div>
                <Ic.Next size={20} className="text-[var(--ol-gold)]" />
              </Link>
            ))}
          </div>
          <p className="mt-8 text-center text-[13.5px] text-[var(--ol-sub)]">이미 회원이신가요? <Link to="/login" className="text-[var(--ol-gold)] font-semibold">로그인</Link></p>
        </div>
      </Moon>
    </div>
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
              <span className="w-[56px] h-[56px] rounded-full border border-[var(--ol-gold)] flex items-center justify-center ol-serif text-[19px] font-bold text-[var(--ol-gold)] flex-shrink-0">19+</span>
              <p className="text-[14px] leading-relaxed text-[var(--ol-sub)]"><b className="text-[var(--ol-text)]">만 19세 이상</b>만 이용하실 수 있습니다.<br />생년월일로 나이를 확인해요.</p>
            </div>
            <p className="mt-7 text-[13px] font-semibold text-[var(--ol-sub)]">생년월일</p>
            <div className="mt-2 grid grid-cols-[1.4fr_1fr_1fr] gap-2">
              <input className="ol-input text-center" inputMode="numeric" maxLength={4} placeholder="YYYY" value={y} onChange={e => setY(e.target.value.replace(/\D/g, ''))} />
              <input className="ol-input text-center" inputMode="numeric" maxLength={2} placeholder="MM" value={m} onChange={e => setM(e.target.value.replace(/\D/g, ''))} />
              <input className="ol-input text-center" inputMode="numeric" maxLength={2} placeholder="DD" value={d} onChange={e => setD(e.target.value.replace(/\D/g, ''))} />
            </div>
            <button onClick={() => setAgree(a => !a)} className="mt-5 flex items-start gap-2.5 text-left">
              <span className={`mt-0.5 w-[22px] h-[22px] rounded-md border flex-shrink-0 flex items-center justify-center ${agree ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : 'border-[var(--ol-line)]'}`}>{agree && <Ic.Check size={15} strokeWidth={2.6} />}</span>
              <span className="text-[13.5px] leading-relaxed text-[var(--ol-sub)]">본인은 만 19세 이상이며, 이용약관 및 개인정보 처리방침에 동의합니다.</span>
            </button>
            {err && <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p>}
            <button onClick={adultNext} className="mt-7 w-full h-[56px] ol-btn-gold text-[16px]">다음</button>
          </div>
        )}
        {step === 1 && (
          <div className="mt-8 ol-fade-in">
            <button onClick={() => toast.info('카카오 간편가입은 연결 준비 중이에요. 아이디로 가입해 주세요')} className="w-full h-[54px] rounded-[12px] bg-[#FEE500] text-[#191600] font-bold text-[15.5px] flex items-center justify-center gap-2"><Ic.Kakao size={20} />카카오로 간편가입</button>
            <div className="my-6 flex items-center gap-3 text-[12px] text-[var(--ol-mute)]"><span className="flex-1 h-px bg-[var(--ol-line2)]" />또는 아이디로 가입<span className="flex-1 h-px bg-[var(--ol-line2)]" /></div>
            <div className="space-y-4">
              <Field label="아이디" hint={idState === 'ok' ? '쓸 수 있는 아이디예요' : idState === 'bad' ? '영문 소문자·숫자·_ 4~20자, 다른 사람이 쓰지 않는 아이디' : '영문 소문자·숫자·_ 4~20자'}>
                <input className="ol-input" value={f.loginId} onChange={e => { set('loginId')(e); setIdState(''); }} onBlur={checkId} autoCapitalize="none" placeholder="아이디" />
              </Field>
              <Field label="비밀번호"><input className="ol-input" type="password" value={f.password} onChange={set('password')} placeholder="6자 이상" autoComplete="new-password" /></Field>
              <Field label="비밀번호 확인"><input className="ol-input" type="password" value={f.confirmPassword} onChange={set('confirmPassword')} placeholder="한 번 더" autoComplete="new-password" /></Field>
              <Field label="닉네임 (선택)"><input className="ol-input" value={f.nickname} onChange={set('nickname')} maxLength={20} placeholder="커뮤니티에 보이는 이름" /></Field>
              <Field label="휴대폰 번호 (선택)" hint="멤버십 상담 연락에 써요"><input className="ol-input" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={13} placeholder="010-0000-0000" /></Field>
            </div>
            {err && <p className="mt-4 text-[13px] text-[#ff8a7a]">{err}</p>}
            <button disabled={busy} onClick={submit} className="mt-7 w-full h-[56px] ol-btn-gold text-[16px]">{busy ? '가입 중…' : '가입하기'}</button>
          </div>
        )}
        {step === 2 && <JoinDone onGo={() => nav('/', { replace: true })} text="ONE LINE 회원이 되신 것을 환영합니다" />}
      </div>
    </div>
  );
}

function JoinDone({ onGo, text, sub }: { onGo: () => void; text: string; sub?: string }) {
  return (
    <div className="mt-14 text-center ol-fade-in">
      <div className="mx-auto w-[88px] h-[88px] rounded-full border border-[var(--ol-gold)] ol-glow flex items-center justify-center text-[var(--ol-gold)]"><Ic.Check size={42} strokeWidth={1.5} /></div>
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
            <Field label="비밀번호"><input className="ol-input" type="password" value={f.password} onChange={set('password')} placeholder="6자 이상" autoComplete="new-password" /></Field>
            <Field label="비밀번호 확인"><input className="ol-input" type="password" value={f.confirmPassword} onChange={set('confirmPassword')} placeholder="한 번 더" autoComplete="new-password" /></Field>
            <Field label="담당자명"><input className="ol-input" value={f.managerName} onChange={set('managerName')} maxLength={20} placeholder="홍길동" /></Field>
            <Field label="연락처"><input className="ol-input" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={13} placeholder="010-0000-0000" /></Field>
            <Field label="업장명 (선택)"><input className="ol-input" value={f.businessName} onChange={set('businessName')} maxLength={40} placeholder="업장 또는 상호" /></Field>
            <button onClick={() => setAdult(a => !a)} className="flex items-start gap-2.5 text-left">
              <span className={`mt-0.5 w-[22px] h-[22px] rounded-md border flex-shrink-0 flex items-center justify-center ${adult ? 'bg-[var(--ol-gold)] border-[var(--ol-gold)] text-black' : 'border-[var(--ol-line)]'}`}>{adult && <Ic.Check size={15} strokeWidth={2.6} />}</span>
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
            <label className="mt-4 h-[190px] rounded-[16px] border border-dashed border-[var(--ol-line)] bg-[#111114] flex flex-col items-center justify-center gap-2 cursor-pointer overflow-hidden">
              {file ? (
                file.type.startsWith('image/') ? <img src={URL.createObjectURL(file)} alt="사업자등록증 미리보기" className="h-full w-full object-contain" /> : <span className="text-[14px]">{file.name}</span>
              ) : (
                <>
                  <span className="w-[52px] h-[52px] rounded-full border border-[var(--ol-gold)]/50 flex items-center justify-center text-[var(--ol-gold)]"><Ic.Upload size={24} /></span>
                  <span className="text-[14px] text-[var(--ol-gold)] font-semibold">파일 선택</span>
                </>
              )}
              <input type="file" accept="image/jpeg,image/png" className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
            </label>
            <p className="mt-3 text-[12.5px] text-[var(--ol-mute)]">부장 개인으로 활동하시면 건너뛰어도 돼요. 업장 등록 때 다시 받아요.</p>
            {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
            <div className="mt-7 grid grid-cols-[1fr_2fr] gap-2">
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
