import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../lib/api';

const ALL_SLOTS: string[] = [];
for (let h = 7; h <= 23; h++) {
  for (let m = 0; m < 60; m += 5) {
    if (h === 23 && m > 0) break;
    ALL_SLOTS.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
  }
}

export default function JumpSettings() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const [job, setJob] = useState<any>(null);
  const [setting, setSetting] = useState<any>(null);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [maxPerDay, setMaxPerDay] = useState(3);
  const [isActive, setIsActive] = useState(false);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/jobs/my/posts/${jobId}`).then(r => setJob(r.data)).catch(() => {});
    api.get(`/jump/${jobId}`).then(r => {
      const s = r.data;
      setSetting(s);
      if (s) {
        setSelectedSlots(JSON.parse(s.timeSlots || '[]'));
        setMaxPerDay(s.maxPerDay || 3);
        setIsActive(s.isActive || false);
      }
    }).catch(() => {});
    api.get('/credits/balance').then(r => setBalance(r.data.balance)).catch(() => {});
    api.get('/jump/slots').then(() => {}).catch(() => {});
  }, [jobId]);

  function toggleSlot(slot: string) {
    setSelectedSlots(prev =>
      prev.includes(slot) ? prev.filter(s => s !== slot) : [...prev, slot]
    );
  }

  async function handleSave() {
    if (selectedSlots.length === 0) { setError('최소 1개의 시간대를 선택하세요'); return; }
    setLoading(true); setError('');
    try {
      await api.put(`/jump/${jobId}`, {
        timeSlots: JSON.stringify(selectedSlots),
        maxPerDay,
        isActive,
      });
      alert('저장되었습니다.');
      navigate('/business/dashboard');
    } catch (e: any) {
      setError(e.response?.data?.error || '저장 실패');
    } finally {
      setLoading(false);
    }
  }

  const jumpCostPerSlot = 10; // credits per jump
  const estimatedDailyCost = Math.min(selectedSlots.length, maxPerDay) * jumpCostPerSlot;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/business/dashboard')} className="text-gray-400 hover:text-gray-600">
          ← 뒤로
        </button>
        <h1 className="text-2xl font-bold">자동 점프 설정</h1>
      </div>

      {job && (
        <div className="bg-rose-50 border border-rose-100 rounded-xl p-4 mb-6">
          <p className="text-sm font-semibold text-rose-800">{job.title}</p>
          <p className="text-xs text-rose-600">{job.regionCity} {job.regionDetail}</p>
        </div>
      )}

      {/* Balance */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">현재 크레딧 잔액</p>
          <p className="text-2xl font-bold text-rose-500">{balance.toLocaleString()}</p>
        </div>
        <div className="text-right text-xs text-gray-500">
          <p>점프 1회 = 10 크레딧</p>
          <p className="mt-1">예상 일일 사용: <span className="font-semibold text-rose-600">{estimatedDailyCost} 크레딧</span></p>
        </div>
      </div>

      {/* Activate Toggle */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold">자동 점프 {isActive ? '활성화됨' : '비활성화됨'}</p>
            <p className="text-xs text-gray-500 mt-0.5">활성화 시 설정한 시간대에 자동으로 점프합니다</p>
          </div>
          <button
            onClick={() => setIsActive(p => !p)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${isActive ? 'bg-rose-500' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${isActive ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
      </div>

      {/* Max per day */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <h2 className="font-semibold mb-3">일일 최대 점프 횟수</h2>
        <div className="flex items-center gap-4">
          <input
            type="range"
            min={1}
            max={12}
            value={maxPerDay}
            onChange={e => setMaxPerDay(Number(e.target.value))}
            className="flex-1 accent-rose-500"
          />
          <span className="text-2xl font-bold text-rose-500 w-12 text-center">{maxPerDay}</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">최대 12회/일, 선택된 시간대 수와 최솟값이 적용됩니다</p>
      </div>

      {/* Time Slots */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">점프 시간대 선택</h2>
          <span className="text-xs text-gray-500">{selectedSlots.length}개 선택됨</span>
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {ALL_SLOTS.map(slot => (
            <button
              key={slot}
              type="button"
              onClick={() => toggleSlot(slot)}
              className={`py-2 rounded-lg text-xs font-medium border transition ${
                selectedSlots.includes(slot)
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'border-gray-200 text-gray-600 hover:border-rose-300'
              }`}
            >
              {slot}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-3">07:00 ~ 23:00 사이에서 선택 가능</p>
      </div>

      {/* Selected slots summary */}
      {selectedSlots.length > 0 && (
        <div className="bg-gray-50 rounded-xl border border-gray-200 p-4 mb-5">
          <p className="text-xs font-semibold text-gray-500 mb-2">선택된 시간대</p>
          <div className="flex flex-wrap gap-1">
            {[...selectedSlots].sort().map(slot => (
              <span key={slot} className="bg-rose-100 text-rose-700 text-xs px-2 py-0.5 rounded-full">{slot}</span>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      <div className="flex gap-3">
        <button onClick={() => navigate('/business/dashboard')} className="flex-1 border border-gray-300 py-3 rounded-xl text-sm font-medium hover:bg-gray-50">
          취소
        </button>
        <button onClick={handleSave} disabled={loading} className="flex-1 bg-rose-500 text-white py-3 rounded-xl font-bold hover:bg-rose-600 transition disabled:opacity-50">
          {loading ? '저장 중...' : '설정 저장'}
        </button>
      </div>
    </div>
  );
}
