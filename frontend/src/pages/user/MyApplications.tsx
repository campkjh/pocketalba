import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';

interface Application {
  id: string; createdAt: string; message?: string;
  jobPost: { id: string; title: string; status: string; regionCity: string; };
}

export default function MyApplications() {
  const [applications, setApplications] = useState<Application[]>([]);

  useEffect(() => {
    api.get('/jobs/my/applications').then(r => setApplications(r.data));
  }, []);

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">지원 현황</h1>
      {applications.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <p>지원한 공고가 없습니다.</p>
          <Link to="/jobs" className="btn-primary mt-4 inline-block">공고 보러가기</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map(app => (
            <div key={app.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <Link to={`/jobs/${app.jobPost.id}`} className="font-semibold hover:text-primary-500">
                    {app.jobPost.title}
                  </Link>
                  <p className="text-sm text-gray-500 mt-0.5">{app.jobPost.regionCity}</p>
                  {app.message && <p className="text-sm text-gray-600 mt-2 bg-gray-50 p-2 rounded">{app.message}</p>}
                </div>
                <p className="text-xs text-gray-400">{new Date(app.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
