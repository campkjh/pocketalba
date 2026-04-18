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
