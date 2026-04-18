import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { openPostcode } from '../hooks/useDaumPostcode';

const DOMAINS = ['gmail.com', 'naver.com', 'daum.net', 'kakao.com', 'hanmail.net', 'yahoo.com', '직접입력'];
const TERMS = `제1조 (목적) 이 약관은 포켓알바가 제공하는 서비스의 이용 조건을 규정합니다.\n제2조 (서비스) 구인 공고 게시, 크레딧 충전, 배너 광고 등을 제공합니다.\n제3조 (의무) 허위 정보 게시 시 서비스 이용이 제한될 수 있습니다.`;
const PRIVACY = `1. 수집 항목: 휴대폰, 이메일, 사업자등록번호 등\n2. 수집 목적: 본인확인 및 서비스 제공\n3. 보유 기간: 회원 탈퇴 시까지`;

type Step = 1 | 2 | 3;

export default function RegisterBusiness() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(1);
  const [termsOk, setTermsOk] = useState(false);
  const [privacyOk, setPrivacyOk] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [referralValid, setReferralValid] = useState<null | { reward: number }>(null);
  const [customDomain, setCustomDomain] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [f, setF] = useState({
    phone: '', emailId: '', emailDomain: 'gmail.com',
    password: '', confirmPassword: '', dateOfBirth: '', gender: '',
    industry: '', businessName: '', businessRegNumber: '', businessAddress: '',
    businessAddressDetail: '', contactNumber: '', kakaoId: '', lineId: '',
    wechatId: '', telegramId: '', referralCode: '',
  });

  function ch(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = e.target;
    if (name === 'businessRegNumber') {
      const digits = value.replace(/\D/g, '').slice(0, 10);
      const fmt = digits.length >= 6 ? `${digits.slice(0,3)}-${digits.slice(3,5)}-${digits.slice(5)}` : digits;
      setF(p => ({ ...p, businessRegNumber: fmt })); return;
    }
    if (name === 'contactNumber') {
      const digits = value.replace(/\D/g, '').slice(0, 11);
      const fmt = digits.length === 11 ? `${digits.slice(0,3)}-${digits.slice(3,7)}-${digits.slice(7)}` : digits;
      setF(p => ({ ...p, contactNumber: fmt })); return;
    }
    if (name === 'phone') {
      const digits = value.replace(/\D/g, '').slice(0, 11);
      setF(p => ({ ...p, phone: digits })); return;
    }
    setF(p => ({ ...p, [name]: value }));
  }

  function sendCode() {
    if (!f.phone) { setError('휴대폰 번호를 입력하세요'); return; }
    alert('인증번호 발송 (데모: 1234)'); setError('');
  }

  function verifyPhone() {
    if (verifyCode === '1234') { setPhoneVerified(true); setError(''); }
    else setError('인증번호가 올바르지 않습니다');
  }

  async function verifyReferral() {
    try {
      const { data } = await api.post('/auth/verify-referral', { code: f.referralCode });
      setReferralValid({ reward: data.reward });
    } catch { setReferralValid(null); setError('유효하지 않은 추천인 코드입니다'); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneVerified) { setError('휴대폰 인증을 완료하세요'); return; }
    if (f.password !== f.confirmPassword) { setError('비밀번호가 일치하지 않습니다'); return; }
    if (f.password.length < 4 || f.password.length > 12) { setError('비밀번호는 4~12자'); return; }
    if (!f.kakaoId || !f.lineId || !f.wechatId || !f.telegramId) { setError('SNS ID를 모두 입력하세요'); return; }

    const domain = f.emailDomain === '직접입력' ? customDomain : f.emailDomain;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register/business', { ...f, emailDomain: domain });
      localStorage.setItem('token', data.token);
      setStep(3);
    } catch (e: any) { setError(e.response?.data?.error || '등록 실패'); }
    finally { setLoading(false); }
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400';
  const lbl = 'block text-sm font-medium text-gray-700 mb-1';

  if (step === 1) return (
    <div className="max-w-lg mx-auto mt-8">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <h1 className="text-2xl font-bold mb-6">사업자 회원가입</h1>
        <p className="text-sm font-semibold text-gray-500 mb-4">Step 1 · 약관 동의</p>
        {[
          { label: '이용약관 (필수)', text: TERMS, ok: termsOk, set: setTermsOk },
          { label: '개인정보처리방침 (필수)', text: PRIVACY, ok: privacyOk, set: setPrivacyOk },
        ].map(t => (
          <div key={t.label} className="mb-5">
            <p className="font-medium text-sm mb-2">{t.label}</p>
            <div className="h-32 overflow-y-auto border rounded-lg p-3 text-xs text-gray-600 bg-gray-50 whitespace-pre-wrap">{t.text}</div>
            <label className="flex items-center gap-2 mt-2 cursor-pointer text-sm">
              <input type="checkbox" checked={t.ok} onChange={e => t.set(e.target.checked)} />
              동의합니다
            </label>
          </div>
        ))}
        <button
          className="w-full bg-rose-500 text-white py-2.5 rounded-lg font-semibold hover:bg-rose-600 transition"
          onClick={() => { if (!termsOk || !privacyOk) alert('모든 약관에 동의해야 합니다'); else setStep(2); }}
        >다음</button>
      </div>
    </div>
  );

  if (step === 2) return (
    <div className="max-w-lg mx-auto mt-8 mb-12">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <h1 className="text-2xl font-bold mb-2">사업자 회원가입</h1>
        <p className="text-sm font-semibold text-gray-500 mb-6">Step 2 · 정보 입력</p>
        <form onSubmit={submit} className="space-y-4">

          {/* Phone */}
          <div>
            <label className={lbl}>휴대폰 번호 (본인인증)</label>
            <div className="flex gap-2">
              <input className={`${inp} flex-1`} name="phone" placeholder="01012341234" value={f.phone} onChange={ch} required />
              <button type="button" className="bg-gray-100 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-200" onClick={sendCode}>발송</button>
            </div>
            {!phoneVerified && (
              <div className="flex gap-2 mt-2">
                <input className={`${inp} flex-1`} placeholder="인증번호 4자리" value={verifyCode} onChange={e => setVerifyCode(e.target.value)} />
                <button type="button" className="bg-gray-100 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-200" onClick={verifyPhone}>확인</button>
              </div>
            )}
            {phoneVerified && <p className="text-green-600 text-xs mt-1">✓ 인증 완료</p>}
          </div>

          {/* Email */}
          <div>
            <label className={lbl}>이메일</label>
            <div className="flex gap-1 items-center">
              <input className={`${inp} flex-1`} name="emailId" placeholder="아이디" value={f.emailId} onChange={ch} required />
              <span className="text-gray-500 text-sm">@</span>
              <select className={`${inp} flex-1`} name="emailDomain" value={f.emailDomain} onChange={ch}>
                {DOMAINS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            {f.emailDomain === '직접입력' && (
              <input className={`${inp} mt-2`} placeholder="도메인 직접 입력 (예: company.com)" value={customDomain} onChange={e => setCustomDomain(e.target.value)} required />
            )}
          </div>

          {/* Password */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={lbl}>비밀번호 (4~12자)</label>
              <input className={inp} name="password" type="password" value={f.password} onChange={ch} required minLength={4} maxLength={12} />
            </div>
            <div>
              <label className={lbl}>비밀번호 확인</label>
              <input className={inp} name="confirmPassword" type="password" value={f.confirmPassword} onChange={ch} required />
            </div>
          </div>

          {/* DOB + Gender */}
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>생년월일</label><input className={inp} name="dateOfBirth" type="date" value={f.dateOfBirth} onChange={ch} /></div>
            <div>
              <label className={lbl}>성별</label>
              <select className={inp} name="gender" value={f.gender} onChange={ch}>
                <option value="">선택</option><option value="MALE">남성</option><option value="FEMALE">여성</option><option value="OTHER">기타</option>
              </select>
            </div>
          </div>

          {/* Industry */}
          <div>
            <label className={lbl}>업종 *</label>
            <select className={inp} name="industry" value={f.industry} onChange={ch} required>
              <option value="">선택</option>
              <option value="ROOM_SALON">룸살롱</option><option value="KARAOKE">노래방</option>
              <option value="MASSAGE">마사지</option><option value="OTHER">기타</option>
            </select>
          </div>

          {/* Business Info (optional) */}
          <hr className="my-1" />
          <p className="text-xs text-gray-400 font-semibold">사업장 정보 (선택)</p>
          <div><label className={lbl}>업체명</label><input className={inp} name="businessName" value={f.businessName} onChange={ch} /></div>
          <div>
            <label className={lbl}>사업자등록번호 (자동 형식: 000-00-00000)</label>
            <input className={inp} name="businessRegNumber" value={f.businessRegNumber} onChange={ch} placeholder="10자리 숫자" maxLength={12} />
          </div>
          <div>
            <label className={lbl}>사업장 주소</label>
            <input className={inp} name="businessAddress" value={f.businessAddress} placeholder="클릭하여 주소 검색" readOnly onClick={() => openPostcode(data => {
              setF(p => ({ ...p, businessAddress: data.roadAddress || data.address }));
            })} style={{ cursor: 'pointer' }} />
            <input className={`${inp} mt-2`} name="businessAddressDetail" value={f.businessAddressDetail} onChange={ch} placeholder="상세 주소" />
          </div>
          <div>
            <label className={lbl}>연락처 (자동 형식: 010-0000-0000)</label>
            <input className={inp} name="contactNumber" value={f.contactNumber} onChange={ch} placeholder="01012341234" maxLength={13} />
          </div>

          {/* SNS IDs */}
          <hr className="my-1" />
          <p className="text-xs text-gray-400 font-semibold">SNS ID (필수)</p>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>KakaoTalk ID</label><input className={inp} name="kakaoId" value={f.kakaoId} onChange={ch} required /></div>
            <div><label className={lbl}>LINE ID</label><input className={inp} name="lineId" value={f.lineId} onChange={ch} required /></div>
            <div><label className={lbl}>WeChat ID</label><input className={inp} name="wechatId" value={f.wechatId} onChange={ch} required /></div>
            <div><label className={lbl}>Telegram ID</label><input className={inp} name="telegramId" value={f.telegramId} onChange={ch} required /></div>
          </div>

          {/* Referral */}
          <div>
            <label className={lbl}>추천인 코드 (선택)</label>
            <div className="flex gap-2">
              <input className={`${inp} flex-1`} name="referralCode" value={f.referralCode} onChange={ch} placeholder="코드 입력" />
              <button type="button" className="bg-gray-100 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-200" onClick={verifyReferral}>확인</button>
            </div>
            {referralValid && <p className="text-green-600 text-xs mt-1">✓ 유효한 코드 — {referralValid.reward} 크레딧 지급 예정</p>}
          </div>

          {/* Credit description */}
          <div className="bg-rose-50 border border-rose-100 rounded-lg p-3 text-xs text-rose-700">
            💡 크레딧은 공고 점프(상단 노출)와 배너 광고에 사용됩니다.
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button type="button" className="flex-1 border border-gray-300 py-2.5 rounded-lg text-sm font-medium hover:bg-gray-50" onClick={() => setStep(1)}>이전</button>
            <button type="submit" className="flex-1 bg-rose-500 text-white py-2.5 rounded-lg font-semibold hover:bg-rose-600 transition disabled:opacity-50" disabled={loading}>
              {loading ? '처리 중...' : '가입 완료'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div className="max-w-sm mx-auto mt-20">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
        </div>
        <h2 className="text-2xl font-bold mb-2">가입 완료!</h2>
        <p className="text-gray-500 mb-6">사업자 회원가입이 완료되었습니다.</p>
        <button className="w-full bg-rose-500 text-white py-2.5 rounded-lg font-semibold hover:bg-rose-600 transition" onClick={() => navigate('/business/dashboard')}>대시보드로 이동</button>
      </div>
    </div>
  );
}
