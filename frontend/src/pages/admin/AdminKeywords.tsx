import { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

export default function AdminKeywords() {
  const [keywords, setKeywords] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState('JOB');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function load() {
    api.get('/admin/keywords').then(r => setKeywords(r.data)).catch(() => {});
  }

  useEffect(() => { load(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true); setError('');
    try {
      await api.post('/admin/keywords', { name: name.trim(), type });
      setName('');
      load();
    } catch (e: any) {
      setError(e.response?.data?.error || '추가 실패');
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('삭제하시겠습니까?')) return;
    await api.delete(`/admin/keywords/${id}`).catch(() => {});
    load();
  }

  const jobKeywords = keywords.filter(k => k.type === 'JOB');
  const benefitKeywords = keywords.filter(k => k.type === 'BENEFIT');

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">키워드 관리</h1>

      {/* Add form */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-6">
        <h2 className="font-semibold mb-3">키워드 추가</h2>
        <form onSubmit={handleAdd} className="flex gap-3">
          <select
            value={type}
            onChange={e => setType(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <option value="JOB">공고 키워드</option>
            <option value="BENEFIT">복리후생</option>
          </select>
          <input
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            placeholder="키워드명"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
          <button className="bg-rose-500 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-rose-600 transition" disabled={loading}>
            추가
          </button>
        </form>
        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Job Keywords */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold mb-3">공고 키워드 <span className="text-gray-400 text-sm">({jobKeywords.length})</span></h2>
          {jobKeywords.length === 0 ? (
            <p className="text-sm text-gray-400">없음</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {jobKeywords.map(k => (
                <span key={k.id} className="flex items-center gap-1 bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full">
                  {k.name}
                  <button onClick={() => handleDelete(k.id)} className="ml-1 text-blue-400 hover:text-red-500 leading-none">×</button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Benefit Keywords */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold mb-3">복리후생 키워드 <span className="text-gray-400 text-sm">({benefitKeywords.length})</span></h2>
          {benefitKeywords.length === 0 ? (
            <p className="text-sm text-gray-400">없음</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {benefitKeywords.map(k => (
                <span key={k.id} className="flex items-center gap-1 bg-green-50 text-green-700 text-sm px-3 py-1 rounded-full">
                  ✓ {k.name}
                  <button onClick={() => handleDelete(k.id)} className="ml-1 text-green-400 hover:text-red-500 leading-none">×</button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
