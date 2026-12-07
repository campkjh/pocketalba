import axios from 'axios';
import { upload } from '@vercel/blob/client';

const api = axios.create({ baseURL: '/api' });

// 운영(Vercel)은 요청 본문이 4.5MB 까지라 사진·영상을 서버로 못 보냄.
// FormData 안의 파일을 먼저 Vercel Blob 에 직접 올리고, 그 자리에 주소 문자열을 넣어서 보냄.
// 로컬은 서버가 꺼 두므로(/uploads/config → blob:false) 예전처럼 파일 그대로 보냄.
let blobOn: Promise<boolean> | null = null;
function blobEnabled() {
  if (!blobOn) blobOn = axios.get('/api/uploads/config').then(r => !!r.data?.blob).catch(() => false);
  return blobOn;
}

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-m4v': 'm4v',
};

async function toBlobUrl(file: File, token: string | null): Promise<string> {
  const kind = file.type.startsWith('video/') ? 'video' : 'image';
  const ext = EXT[file.type];
  if (!ext) throw new Error('지원하지 않는 파일 형식이에요');
  const name = `${kind}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const r = await upload(name, file, {
    access: 'public',
    handleUploadUrl: '/api/uploads/token',
    contentType: file.type,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  return r.url;
}

api.interceptors.request.use(async (config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  if (config.data instanceof FormData && await blobEnabled()) {
    const entries = Array.from(config.data.entries());
    if (entries.some(([, v]) => v instanceof File)) {
      const values = await Promise.all(entries.map(([, v]) => (v instanceof File ? toBlobUrl(v, token) : v)));
      const fd = new FormData();
      entries.forEach(([k], i) => fd.append(k, values[i] as string));
      config.data = fd;
    }
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/')) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
