import React, { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';

interface Config { key: string; value: string; }

const CONFIG_LABELS: Record<string, string> = {
  referral_credit_reward: '추천인 크레딧 보상',
  jump_credit_cost: '점프 크레딧 비용',
  banner_top_credit_cost: '상단 배너 크레딧',
  banner_side_credit_cost: '사이드 배너 크레딧',
};

export default function AdminConfig() {
  const [configs, setConfigs] = useState<Config[]>([]);
  const [editing, setEditing] = useState<Record<string, string>>({});

  useEffect(() => {
    api.get('/admin/config').then(r => {
      setConfigs(r.data);
      const vals: Record<string, string> = {};
      r.data.forEach((c: Config) => { vals[c.key] = c.value; });
      setEditing(vals);
    });
  }, []);

  async function save(key: string) {
    await api.patch(`/admin/config/${key}`, { value: editing[key] });
    setConfigs(cs => cs.map(c => c.key === key ? { ...c, value: editing[key] } : c));
    alert('저장되었습니다.');
  }

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">시스템 설정</h1>
      <div className="space-y-4">
        {configs.map(c => (
          <div key={c.key} className="card flex items-center gap-4">
            <div className="flex-1">
              <label className="label">{CONFIG_LABELS[c.key] || c.key}</label>
              <input
                className="input"
                type="number"
                value={editing[c.key] ?? c.value}
                onChange={e => setEditing(prev => ({ ...prev, [c.key]: e.target.value }))}
              />
            </div>
            <button className="btn-primary mt-5" onClick={() => save(c.key)}>저장</button>
          </div>
        ))}
      </div>
    </AdminLayout>
  );
}
