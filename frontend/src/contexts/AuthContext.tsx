import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../lib/api';

interface BusinessProfile {
  id: string; phone: string; emailId: string; emailDomain: string;
  industry: string; businessName?: string; businessAddress?: string;
  level: string; totalCharged: number;
  kakaoId: string; lineId: string; wechatId: string; telegramId: string;
  contactNumber?: string;
}

interface User {
  id: string;
  role: 'USER' | 'BUSINESS' | 'ADMIN';
  email: string;
  creditBalance?: { amount: number };
  businessProfile?: BusinessProfile;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchMe() {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
    } catch {
      setUser(null);
    }
  }

  useEffect(() => {
    // 원라인 앱에서 열림(?ol=<표>) — 원라인 계정으로 바로 로그인(261216 한 지갑). 표는 주소에서 바로 지운다.
    const q = new URLSearchParams(window.location.search);
    const ol = q.get('ol');
    if (ol) {
      q.delete('ol');
      const rest = q.toString();
      window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash);
      api.post('/auth/oneline', { token: ol })
        .then(({ data }) => { localStorage.setItem('token', data.token); return fetchMe(); })
        .catch(() => (localStorage.getItem('token') ? fetchMe() : undefined))
        .finally(() => setLoading(false));
      return;
    }
    if (localStorage.getItem('token')) {
      fetchMe().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  async function login(email: string, password: string) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    await fetchMe();
  }

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refresh: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
