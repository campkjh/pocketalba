import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

export default function Search() {
  const { user } = useAuth();
  const [, setParams] = useSearchParams();
  const [popular, setPopular] = useState<{ keyword: string; count: number }[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get('/search/popular').then(r => setPopular(r.data.slice(0, 10))).catch(() => {});
    if (user) {
      api.get('/search/history').then(r => setHistory(r.data.slice(0, 10))).catch(() => {});
    }
  }, [user]);

  function doSearch(q: string) {
    if (!q.trim()) return;
    const next = new URLSearchParams();
    next.set('q', q.trim());
    setParams(next);
    // Navigate to jobs with search
    window.location.href = `/jobs?${next}`;
  }

  function removeHistory(kw: string) {
    setHistory(prev => prev.filter(h => h !== kw));
    api.delete(`/search/history/${encodeURIComponent(kw)}`).catch(() => {});
  }

  return (
    <div className="max-w-[600px] mx-auto">
      <h1 className="text-xl font-bold text-[#111111] mb-4">검색</h1>

      {/* Search bar */}
      <div className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            className="w-full bg-[#F9F9F9] rounded-xl px-4 h-[48px] text-base text-[#111111] outline-none placeholder:text-[#D9D9D9]"
            placeholder="업종 지역 키워드로 검색해주세요!"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') doSearch(query); }}
          />
        </div>
        <button
          onClick={() => doSearch(query)}
          className="px-5 h-[48px] bg-[#2C2C2C] text-white rounded-xl text-sm font-semibold hover:bg-[#1a1a1a] transition-colors flex-shrink-0"
        >
          검색
        </button>
      </div>

      {/* Recent searches */}
      {history.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-bold text-[#111111]">최근 검색어</p>
            <button
              onClick={() => { setHistory([]); api.delete('/search/history').catch(() => {}); }}
              className="text-xs text-[#9CA3AF] hover:text-gray-600"
            >
              전체 삭제
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {history.map(h => (
              <div key={h} className="flex items-center gap-1 bg-[#F6F6F6] rounded-full px-3 py-1.5">
                <button onClick={() => doSearch(h)} className="text-sm text-[#444]">{h}</button>
                <button onClick={() => removeHistory(h)} className="text-gray-400 hover:text-gray-600 ml-1 text-xs leading-none">×</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Popular searches */}
      {popular.length > 0 && (
        <div>
          <p className="text-sm font-bold text-[#111111] mb-3">인기 검색어</p>
          <div className="space-y-0 divide-y divide-gray-50">
            {popular.map((p, i) => (
              <button
                key={p.keyword}
                onClick={() => doSearch(p.keyword)}
                className="w-full flex items-center gap-3 py-3 hover:bg-gray-50 rounded-xl px-2 transition-colors text-left"
              >
                <span className={`w-5 text-sm font-bold flex-shrink-0 ${i < 3 ? 'text-[#6067D2]' : 'text-[#9CA3AF]'}`}>
                  {i + 1}
                </span>
                <span className="text-sm text-[#111111] flex-1">{p.keyword}</span>
                {i < 3 && (
                  <span className="text-[10px] font-bold text-[#6067D2] bg-[#F0F0FF] px-1.5 py-0.5 rounded-full flex-shrink-0">HOT</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {popular.length === 0 && history.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <svg className="w-12 h-12 mx-auto mb-3 text-gray-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <p className="text-sm">검색어를 입력해보세요</p>
        </div>
      )}
    </div>
  );
}
