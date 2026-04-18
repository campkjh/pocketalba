import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

export default function AdminNotices() {
  const [notices, setNotices] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.get('/admin/notices').then(r => setNotices(r.data)).catch(() => {}); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData();
    fd.append('title', title);
    fd.append('content', content);
    fd.append('isPinned', String(isPinned));
    if (image) fd.append('image', image);
    try {
      const r = await api.post('/admin/notices', fd);
      setNotices(prev => [r.data, ...prev]);
      setTitle(''); setContent(''); setIsPinned(false); setImage(null);
    } catch {}
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('삭제하시겠습니까?')) return;
    await api.delete(`/admin/notices/${id}`);
    setNotices(prev => prev.filter(n => n.id !== id));
  }

  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400';

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">공지사항 관리</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-card p-6 mb-6 space-y-3">
        <h2 className="font-semibold">새 공지 작성</h2>
        <input className={inp} placeholder="제목" value={title} onChange={e => setTitle(e.target.value)} required />
        <textarea className={`${inp} h-32 resize-none`} placeholder="내용" value={content} onChange={e => setContent(e.target.value)} required />
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input type="checkbox" checked={isPinned} onChange={e => setIsPinned(e.target.checked)} />
            <span>상단 고정 (필독)</span>
          </label>
          <div>
            <label className="text-xs text-gray-500 block mb-1">이미지 첨부</label>
            <input type="file" accept="image/*" className="text-sm" onChange={e => setImage(e.target.files?.[0] || null)} />
          </div>
        </div>
        <button type="submit" disabled={loading} className="bg-primary-500 text-white px-5 py-2 rounded-xl text-sm font-semibold hover:bg-primary-600 disabled:opacity-50">
          {loading ? '저장 중...' : '공지 등록'}
        </button>
      </form>

      <div className="space-y-3">
        {notices.map(n => (
          <div key={n.id} className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {n.isPinned && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">📌 고정</span>}
                  <span className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="font-bold">{n.title}</p>
                <p className="text-sm text-gray-600 mt-1 line-clamp-3 whitespace-pre-wrap">{n.content}</p>
                {n.imageUrl && <img src={n.imageUrl} alt="" className="mt-2 w-40 h-24 object-cover rounded-lg" />}
              </div>
              <button onClick={() => handleDelete(n.id)} className="text-xs text-red-500 hover:text-red-700 flex-shrink-0">삭제</button>
            </div>
          </div>
        ))}
        {notices.length === 0 && <div className="text-center py-10 text-gray-400">공지사항이 없습니다.</div>}
      </div>
    </AdminLayout>
  );
}
