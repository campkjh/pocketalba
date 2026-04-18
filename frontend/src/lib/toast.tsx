import { createContext, useContext, useState, ReactNode, useCallback } from 'react';

type Kind = 'success' | 'error' | 'info';
interface ToastItem { id: number; msg: string; kind: Kind }
interface ToastApi { success: (m: string) => void; error: (m: string) => void; info: (m: string) => void }

const Ctx = createContext<ToastApi | null>(null);

let queue: ToastApi | null = null;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback((msg: string, kind: Kind) => {
    const id = Date.now() + Math.random();
    setItems(prev => [...prev, { id, msg, kind }]);
    setTimeout(() => setItems(prev => prev.filter(t => t.id !== id)), 2200);
  }, []);

  const api: ToastApi = {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error'),
    info: (m) => push(m, 'info'),
  };
  queue = api;

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[200] flex flex-col items-center gap-2 px-4">
        {items.map(t => (
          <div key={t.id} className={`rounded-full px-4 py-2 text-[14px] font-bold text-white shadow-lg ${t.kind === 'error' ? 'bg-red-500' : t.kind === 'success' ? 'bg-black' : 'bg-[#333]'}`}>
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
}

export const toast: ToastApi = {
  success: (m) => queue?.success(m),
  error: (m) => queue?.error(m),
  info: (m) => queue?.info(m),
};
