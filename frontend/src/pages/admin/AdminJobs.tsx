import React, { useEffect, useState } from 'react';
import AdminLayout from './AdminLayout';
import api from '../../lib/api';
import StatusBadge from '../../components/StatusBadge';

interface Job {
  id: string; title: string; status: string; createdAt: string;
  businessProfile: { businessName: string; email: string };
}

export default function AdminJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filter, setFilter] = useState('SUBMITTED');

  useEffect(() => {
    api.get('/admin/jobs').then(r => setJobs(r.data));
  }, []);

  async function approve(id: string) {
    await api.patch(`/admin/jobs/${id}/approve`);
    setJobs(js => js.map(j => j.id === id ? { ...j, status: 'APPROVED' } : j));
  }

  async function reject(id: string) {
    const reason = prompt('반려 사유를 입력하세요:');
    if (reason === null) return;
    await api.patch(`/admin/jobs/${id}/reject`, { reason });
    setJobs(js => js.map(j => j.id === id ? { ...j, status: 'REJECTED' } : j));
  }

  const filtered = filter ? jobs.filter(j => j.status === filter) : jobs;
  const STATUS_FILTERS = [
    { value: 'SUBMITTED', label: '제출됨' },
    { value: 'APPROVED', label: '승인됨' },
    { value: 'REJECTED', label: '반려됨' },
    { value: 'EXPIRED', label: '만료' },
    { value: '', label: '전체' },
  ];

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-6">공고 관리</h1>

      <div className="flex gap-2 mb-4">
        {STATUS_FILTERS.map(s => (
          <button key={s.value} onClick={() => setFilter(s.value)}
            className={`px-3 py-1.5 rounded-lg text-sm ${filter === s.value ? 'bg-primary-500 text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map(job => (
          <div key={job.id} className="card">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge status={job.status} />
                  <span className="text-xs text-gray-400">{new Date(job.createdAt).toLocaleDateString()}</span>
                </div>
                <h3 className="font-semibold">{job.title}</h3>
                <p className="text-sm text-gray-500">{job.businessProfile.businessName} · {job.businessProfile.email}</p>
              </div>
              {job.status === 'SUBMITTED' && (
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => approve(job.id)} className="text-sm px-3 py-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600">승인</button>
                  <button onClick={() => reject(job.id)} className="text-sm px-3 py-1.5 bg-red-500 text-white rounded-lg hover:bg-red-600">반려</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="card text-center text-gray-400 py-8">공고가 없습니다.</div>
        )}
      </div>
    </AdminLayout>
  );
}
