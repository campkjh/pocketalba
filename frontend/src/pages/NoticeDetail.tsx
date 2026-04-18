import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../lib/api';

export default function NoticeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<any>(null);

  useEffect(() => {
    api.get(`/notices/${id}`).then(r => setNotice(r.data)).catch(() => navigate('/notices'));
  }, [id]);

  if (!notice) return <div className="text-center py-20 text-gray-400">로딩 중...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={() => navigate('/notices')} className="text-sm text-gray-500 mb-4 hover:text-gray-700">← 목록으로</button>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-6">
        <div className="flex items-center gap-2 mb-3">
          {notice.isPinned && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">📌 필독</span>}
          <span className="text-xs text-gray-400">{new Date(notice.createdAt).toLocaleDateString()}</span>
        </div>
        <h1 className="text-xl font-bold text-[#111111] mb-4">{notice.title}</h1>
        {notice.imageUrl && <img src={notice.imageUrl} alt="" className="w-full h-auto rounded-xl mb-4" />}
        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{notice.content}</p>
      </div>
    </div>
  );
}
