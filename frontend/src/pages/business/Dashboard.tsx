import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import LevelBadge from '../../components/LevelBadge';

const PACKAGES = [
  { credits: 100, price: 100000 },
  { credits: 200, price: 200000 },
  { credits: 300, price: 280000 },
  { credits: 500, price: 450000 },
  { credits: 1000, price: 850000 },
];

const BANKS = ['국민은행','신한은행','우리은행','하나은행','농협은행','기업은행','SC제일은행','씨티은행','카카오뱅크','케이뱅크','토스뱅크','새마을금고','신협','우체국','수협은행','대구은행','부산은행','광주은행','전북은행','경남은행','제주은행','산업은행'];

function MiniChart({ data }: { data: { date: string; views: number; applies: number }[] }) {
  if (!data.length) return <p className="text-xs text-[#9CA3AF]">데이터 없음</p>;
  const maxV = Math.max(...data.map(d => d.views), 1);
  return (
    <div className="flex items-end gap-0.5 h-10">
      {data.slice(-14).map(d => (
        <div key={d.date} className="flex-1 group relative" title={`${d.date}: 조회 ${d.views}`}>
          <div
            className="w-full bg-primary-200 hover:bg-primary-400 rounded-sm transition-colors cursor-pointer"
            style={{ height: `${Math.max((d.views / maxV) * 40, 2)}px` }}
          />
        </div>
      ))}
    </div>
  );
}

function StatCard({ label, value, color, icon }: { label: string; value: string | number; color: string; icon: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 shadow-card p-5"
    >
      <div className="flex items-start justify-between mb-3">
        <p className="text-xs font-medium text-[#6B7280]">{label}</p>
        <span className="text-xl">{icon}</span>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </motion.div>
  );
}

export default function BusinessDashboard() {
  const { user, refresh } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [balance, setBalance] = useState(0);
  const [rechargeAmt, setRechargeAmt] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [depositorName, setDepositorName] = useState('');
  const [statsMap, setStatsMap] = useState<Record<string, any[]>>({});

  useEffect(() => {
    refresh();
    api.get('/jobs/my/posts').then(r => {
      setJobs(r.data);
      r.data.forEach((j: any) => {
        api.get(`/jobs/${j.id}/stats`).then(s => setStatsMap(prev => ({ ...prev, [j.id]: s.data.stats }))).catch(() => {});
      });
    });
    api.get('/credits/balance').then(r => setBalance(r.data.balance));
    api.get('/auth/me').then(r => {
      const name = r.data?.businessProfile?.businessName;
      if (name) setDepositorName(name);
    }).catch(() => {});
  }, []);

  async function handleRecharge(e: React.FormEvent) {
    e.preventDefault();
    if (!bankName || !bankAccount) { alert('은행과 계좌번호를 입력하세요'); return; }
    try {
      await api.post('/credits/recharge', {
        amount: parseInt(rechargeAmt),
        bankName, bankAccount, depositorName,
        note: `${bankName} ${bankAccount} ${depositorName}`,
      });
      alert('충전 요청 접수. 관리자 승인 후 지급됩니다.');
      setRechargeAmt(''); setBankName(''); setBankAccount('');
    } catch (e: any) { alert(e.response?.data?.error || '실패'); }
  }

  async function handleManualJump(jobId: string) {
    try {
      const r = await api.post(`/jump/${jobId}/manual`);
      alert(`점프 완료! 잔여 크레딧: ${r.data.newBalance}`);
      setBalance(r.data.newBalance);
    } catch (e: any) { alert(e.response?.data?.error || '실패'); }
  }

  const bp = user?.businessProfile;
  const approvedJobs = jobs.filter(j => j.status === 'APPROVED');
  const totalViews = jobs.reduce((s, j) => s + j.viewCount, 0);
  const totalApps = jobs.reduce((s, j) => s + j.applicationCount, 0);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-[#111111]">{bp?.businessName || '사업자 대시보드'}</h1>
            {bp?.level && <LevelBadge level={bp.level} />}
          </div>
          <p className="text-sm text-[#6B7280]">총 충전: <span className="font-semibold text-[#111111]">{(bp?.totalCharged ?? 0).toLocaleString()}</span> 크레딧</p>
        </div>
        <Link to="/business/jobs/new" className="btn-primary">+ 공고 등록</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="크레딧 잔액" value={balance.toLocaleString()} color="text-primary-500" icon="💎" />
        <StatCard label="승인된 공고" value={approvedJobs.length} color="text-green-600" icon="✅" />
        <StatCard label="총 조회수" value={totalViews.toLocaleString()} color="text-[#111111]" icon="👁" />
        <StatCard label="총 지원수" value={totalApps.toLocaleString()} color="text-purple-600" icon="📋" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Jobs list */}
        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-bold text-[#111111]">내 공고</h2>
          {jobs.length === 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-10 text-center">
              <p className="text-4xl mb-3">📋</p>
              <p className="text-[#6B7280] font-medium">등록된 공고가 없습니다</p>
              <Link to="/business/jobs/new" className="btn-primary mt-4 inline-flex">첫 공고 등록하기</Link>
            </div>
          )}
          {jobs.map((job, i) => (
            <motion.div
              key={job.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-card p-5"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <StatusBadge status={job.status} />
                    <span className="text-[11px] text-[#9CA3AF]">{new Date(job.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="font-bold text-[#111111] truncate">{job.title}</p>
                  <p className="text-xs text-[#6B7280] mt-0.5">{job.regionCity} {job.regionDetail}</p>
                </div>
                <div className="text-right text-xs text-[#6B7280] flex-shrink-0">
                  <p>👁 {job.viewCount}</p>
                  <p>📋 {job.applicationCount}</p>
                </div>
              </div>

              {statsMap[job.id] && (
                <div className="mb-3">
                  <MiniChart data={statsMap[job.id]} />
                </div>
              )}

              {job.jumpSetting && (
                <div className={`text-xs px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 mb-3 ${
                  job.jumpSetting.isActive ? 'bg-primary-50 text-primary-600' : 'bg-gray-50 text-[#6B7280]'
                }`}>
                  {job.jumpSetting.isActive ? '⚡ 자동점프 활성' : '⏸ 자동점프 비활성'}
                  {job.jumpSetting.isActive && <span>· 오늘 {job.jumpSetting.todayCount}회</span>}
                </div>
              )}

              <div className="flex gap-2">
                {job.status === 'APPROVED' && (
                  <>
                    <button
                      onClick={() => handleManualJump(job.id)}
                      className="text-xs border border-primary-200 text-primary-600 px-3 py-1.5 rounded-xl hover:bg-primary-50 font-medium transition-colors active:scale-95"
                    >
                      ⚡ 수동 점프
                    </button>
                    <Link to={`/business/jump/${job.id}`}
                      className="text-xs border border-gray-200 text-[#6B7280] px-3 py-1.5 rounded-xl hover:bg-gray-50 font-medium transition-colors">
                      자동점프 설정
                    </Link>
                  </>
                )}
                {['DRAFT', 'REJECTED'].includes(job.status) && (
                  <Link to={`/business/jobs/${job.id}/edit`}
                    className="text-xs border border-gray-200 text-[#6B7280] px-3 py-1.5 rounded-xl hover:bg-gray-50 font-medium transition-colors">
                    수정하기
                  </Link>
                )}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Credit recharge */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
            <h3 className="font-bold text-[#111111] mb-3">크레딧 충전</h3>

            <p className="text-xs text-gray-500 mb-2">패키지 선택</p>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {PACKAGES.map(pkg => (
                <button
                  key={pkg.credits}
                  type="button"
                  onClick={() => setRechargeAmt(String(pkg.credits))}
                  className={`rounded-xl border p-2.5 text-center text-xs transition ${
                    rechargeAmt === String(pkg.credits)
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="font-bold">{pkg.credits.toLocaleString()} C</div>
                  <div className="text-gray-500">{(pkg.price / 10000).toFixed(0)}만원</div>
                </button>
              ))}
            </div>

            <form onSubmit={handleRecharge} className="space-y-2">
              <input
                type="number"
                className="input !rounded-xl text-sm"
                placeholder="크레딧 수량"
                value={rechargeAmt}
                onChange={e => setRechargeAmt(e.target.value)}
                required min="1"
              />
              <select
                className="input !rounded-xl text-sm"
                value={bankName}
                onChange={e => setBankName(e.target.value)}
                required
              >
                <option value="">은행 선택</option>
                {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
              <input
                className="input !rounded-xl text-sm"
                placeholder="계좌번호 (- 없이)"
                value={bankAccount}
                onChange={e => setBankAccount(e.target.value)}
                required
              />
              <input
                className="input !rounded-xl text-sm"
                placeholder="입금자명"
                value={depositorName}
                onChange={e => setDepositorName(e.target.value)}
                required
              />
              <button className="btn-primary w-full !py-2.5 text-sm">충전 요청</button>
            </form>
          </div>

          {/* Banner */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
            <h3 className="font-bold text-[#111111] mb-1">배너 광고</h3>
            <p className="text-xs text-[#6B7280] mb-3">상단/사이드 배너 등록 후 관리자 승인 시 게재됩니다.</p>
            <Link to="/business/banners" className="btn-secondary w-full !py-2 text-center block">배너 관리</Link>
          </div>

          {/* Map */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-5">
            <h3 className="font-bold text-[#111111] mb-1">지도 노출</h3>
            <p className="text-xs text-[#6B7280] mb-3">네이버 지도에 업체를 표시합니다. 시간마다 크레딧이 차감됩니다.</p>
            <Link to="/business/map" className="btn-ghost w-full !py-2 text-center block border border-gray-200">지도 설정</Link>
          </div>

          {/* Notifications */}
          <Link to="/notifications"
            className="bg-white rounded-2xl border border-gray-100 shadow-card p-5 flex items-center justify-between hover:shadow-card-hover transition-shadow duration-200 group">
            <span className="font-semibold text-[#111111]">알림 & 메시지</span>
            <svg className="w-5 h-5 text-[#9CA3AF] group-hover:text-primary-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
