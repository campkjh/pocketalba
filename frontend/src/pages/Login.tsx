import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';

const SAVED_EMAIL_KEY = 'saved_email';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(SAVED_EMAIL_KEY);
    if (saved) {
      setEmail(saved);
      setRememberEmail(true);
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (rememberEmail) {
        localStorage.setItem(SAVED_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(SAVED_EMAIL_KEY);
      }
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || '로그인 실패');
    } finally { setLoading(false); }
  }

  return (
    <div className="max-w-sm mx-auto mt-16">
      <div className="bg-white rounded-2xl shadow-card border border-gray-100 p-8">
        <div className="text-center mb-8">
          <Logo className="text-black h-7 w-auto mx-auto mb-4" />
          <h1 className="text-2xl font-black text-[#111111]">로그인</h1>
          <p className="text-sm text-[#6B7280] mt-1">포켓알바에 오신 걸 환영합니다</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">이메일</label>
            <input
              className="input"
              type="email"
              placeholder="이메일을 입력하세요"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
          <div>
            <label className="label">비밀번호</label>
            <input
              className="input"
              type="password"
              placeholder="비밀번호를 입력하세요"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>

          {/* 아이디 저장 */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <div
              onClick={() => setRememberEmail(p => !p)}
              className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-colors flex-shrink-0 ${
                rememberEmail ? 'bg-primary-500 border-primary-500' : 'border-gray-300 bg-white'
              }`}
            >
              {rememberEmail && (
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <span className="text-sm text-[#6B7280]">아이디 저장</span>
          </label>

          {error && (
            <div className="p-3 bg-red-50 rounded-xl border border-red-100">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <button className="w-full py-3 rounded-xl font-bold text-white bg-[#2C2C2C] hover:bg-[#1a1a1a] transition-colors disabled:opacity-50" disabled={loading}>
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <p className="text-center text-sm text-[#6B7280] mt-6">
          계정이 없으신가요?{' '}
          <Link to="/register" className="text-primary-500 hover:text-primary-600 font-semibold">
            회원가입
          </Link>
        </p>
      </div>
    </div>
  );
}
