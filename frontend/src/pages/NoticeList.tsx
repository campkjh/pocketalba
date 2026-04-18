import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';

export default function NoticeList() {
  const [notices, setNotices] = useState<any[]>([]);
  useEffect(() => { api.get('/notices').then(r => setNotices(r.data)).catch(() => {}); }, []);

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">공지사항</h1>
      <div className="space-y-3">
        {notices.map(n => (
          <Link key={n.id} to={`/notices/${n.id}`}
            className="block bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition">
            <div className="flex items-center gap-2 mb-1">
              {n.isPinned && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">📌 필독</span>}
              <span className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleDateString()}</span>
            </div>
            <p className="font-semibold text-[#111111]">{n.title}</p>
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{n.content}</p>
          </Link>
        ))}
        {notices.length === 0 && <div className="text-center py-20 text-gray-400">공지사항이 없습니다.</div>}
      </div>
    </div>
  );
}
