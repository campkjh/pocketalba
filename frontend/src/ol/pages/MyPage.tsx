// 마이페이지: 프로필·멤버십·포인트 → 포인트 충전 / 알구매하기 / 공고등록하기 → 메뉴
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../lib/api';
import type { ShopCardData } from '../../shop/lib';
import * as Ic from '../icons';
import { ago, Empty, errMsg, Field, Img, LoginNeeded, OlHeader, Sheet, VipBadge } from '../ui';
import { PartnerCard } from './Partners';
import { StatusDot, type Manager } from './Managers';

type Me = {
  id: string; role: 'USER' | 'BUSINESS' | 'ADMIN'; email: string; nickname?: string | null; avatarUrl?: string | null;
  membershipTier?: string | null; membershipUntil?: string | null; adultVerifiedAt?: string | null;
  creditBalance?: { amount: number } | null; businessProfile?: { managerName?: string | null; businessName?: string | null };
  /** 원라인 계정(261216 한 지갑) — 포인트 = 원라인 포인트 · 구매도 원라인에서 */ oneline?: boolean;
};
const ptLabel = (me: Me) => (me.oneline ? '원라인 포인트' : '보유 포인트');
const ptAmount = (me: Me) => (me.creditBalance == null ? '-' : me.creditBalance.amount.toLocaleString());
const useMe = () => { const a = useAuth(); return { ...a, me: a.user as unknown as Me | null }; };
const P = (n: number) => `${n.toLocaleString()} P`;
const loginId = (email: string) => (email.endsWith('@id.pocketalba') ? email.split('@')[0] : email);

export default function MyPage() {
  const { me, loading } = useMe();
  const nav = useNavigate();
  const [mgr, setMgr] = useState<(Manager & { adUntil: string | null; recommendUntil: string | null }) | null>(null);
  const isBiz = me?.role === 'BUSINESS' || me?.role === 'ADMIN';
  useEffect(() => { if (isBiz) api.get('/managers/me').then(r => setMgr(r.data)).catch(() => {}); }, [isBiz]);

  if (loading) return <div><OlHeader /><div className="m-4 h-[200px] rounded-[4px] bg-[#141417] animate-pulse" /></div>;
  if (!me) return <div><OlHeader /><LoginNeeded text="로그인하고 멤버 혜택을 받아보세요" /></div>;

  const name = me.businessProfile?.managerName || me.nickname || loginId(me.email);
  const roleChip = me.role === 'ADMIN' ? '관리자' : me.role === 'BUSINESS' ? '부장' : '회원';
  const tier = me.membershipTier;
  const adLeft = mgr?.adUntil ? Math.ceil((new Date(mgr.adUntil).getTime() - Date.now()) / 864e5) : 0;

  const tiles = [
    { icon: Ic.Coin, t: '포인트 충전', to: '/my/points' },
    { icon: Ic.Egg, t: '알구매하기', to: '/my/ads' },
    { icon: Ic.Megaphone, t: '공고등록하기', to: '/my/manager' },
  ];
  const menus: [typeof Ic.Calendar, string, string][] = [
    [Ic.Calendar, '예약/이용 내역', '/my/reservations'],
    [Ic.Receipt, '구매 내역(알/광고)', '/my/purchases'],
    [Ic.Bookmark, '관심 업장', '/my/favorites'],
    [Ic.Crown, '멤버십', '/my/membership'],
    [Ic.Bell, '알림', '/notifications'],
    [Ic.Gear, '계정 설정', '/my/settings'],
  ];

  return (
    <div>
      <OlHeader title="마이페이지" />
      <section className="px-4 pt-5">
        <div className="relative overflow-hidden rounded-[4px] border border-[var(--ol-line)] bg-[radial-gradient(120%_120%_at_100%_0%,#2a2316_0%,#121114_55%,#0d0d10_100%)] p-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Img src={me.avatarUrl || mgr?.photoUrl || null} alt="" className="w-[64px] h-[64px] rounded-full border border-[var(--ol-line)]" />
              <span className="absolute -right-1 -bottom-1 w-[24px] h-[24px] rounded-full bg-[#1a160e] border border-[var(--ol-gold)] flex items-center justify-center text-[var(--ol-gold)]"><Ic.CrownFill size={13} /></span>
            </div>
            <div className="min-w-0">
              <span className="inline-flex h-[20px] px-2 rounded-[3px] bg-[var(--ol-gold)]/15 border border-[var(--ol-gold)]/40 text-[11px] font-semibold text-[var(--ol-gold)] items-center">{roleChip}</span>
              <p className="mt-1 ol-serif-kr text-[20px] font-semibold truncate">{name}{me.role === 'BUSINESS' && !name.endsWith('부장') ? ' 부장' : ''}</p>
              <p className="text-[12.5px] text-[var(--ol-sub)]">멤버십 <span className="mx-1 text-[var(--ol-mute)]">|</span><b className={tier ? 'text-[var(--ol-gold)]' : 'text-[var(--ol-mute)] font-normal'}>{tier ?? '없음'}</b></p>
            </div>
          </div>
          <div className="mt-5 pt-4 border-t border-[var(--ol-line2)] flex items-end justify-between">
            <div>
              <p className="text-[12.5px] text-[var(--ol-sub)]">{ptLabel(me)}</p>
              <p className="mt-0.5 ol-serif text-[28px] font-semibold ol-gold-text leading-none">{ptAmount(me)} <span className="text-[18px]">P</span></p>
            </div>
            <Link to="/my/points?tab=log" className="text-[13px] text-[var(--ol-sub)] flex items-center">포인트 내역<Ic.Next size={15} /></Link>
          </div>
        </div>
      </section>

      {isBiz ? (
        <section className="px-4 pt-4">
          <div className="grid grid-cols-3 gap-2.5">
            {tiles.map(t => (
              <Link key={t.t} to={t.to} className="ol-card h-[104px] flex flex-col items-center justify-center gap-2 active:scale-[.98] transition">
                <span className="w-[44px] h-[44px] ol-tile-r border border-[var(--ol-gold)]/25 flex items-center justify-center text-[var(--ol-gold)]"><t.icon size={22} /></span>
                <span className="text-[13.5px] font-semibold">{t.t}</span>
              </Link>
            ))}
          </div>
          <Link to="/my/manager" className="mt-2.5 ol-card px-4 py-3.5 flex items-center gap-3">
            <Ic.Megaphone size={20} className="text-[var(--ol-gold)]" />
            <div className="flex-1 min-w-0 text-[13.5px]">
              {!mgr ? <span className="text-[var(--ol-sub)]">아직 공고가 없어요. 공고를 등록하고 알을 구매하면 노출돼요.</span>
                : adLeft > 0 ? <span>내 공고 <b className="text-[var(--ol-gold)]">노출 중</b> · {adLeft}일 남음{mgr.isRecommended && ' · 추천 부장'}</span>
                : <span>내 공고 <b className="text-[#ff8a7a]">노출 종료</b> · 알을 구매해 다시 노출하세요</span>}
            </div>
            {mgr && <StatusDot s={mgr.status} />}
          </Link>
        </section>
      ) : (
        <section className="px-4 pt-4">
          <Link to="/vip/apply/GOLD" className="ol-card-gold px-4 py-4 flex items-center gap-3">
            <Ic.Crown size={22} className="text-[var(--ol-gold)]" />
            <div className="flex-1"><p className="text-[14.5px] font-semibold">{tier ? `${tier} 멤버십 이용 중` : '프라이빗 멤버십 신청'}</p><p className="text-[12px] text-[var(--ol-sub)] mt-0.5">{tier ? '전담 컨시어지에게 예약을 맡기세요' : 'VIP 의전 · 전담 컨시어지 · 법인 증빙'}</p></div>
            <Ic.Next size={18} className="text-[var(--ol-gold)]" />
          </Link>
          <Link to="/join/business" className="mt-2.5 ol-card px-4 py-3.5 flex items-center gap-3 text-[13.5px] text-[var(--ol-sub)]">
            <Ic.Building size={20} className="text-[var(--ol-gold)]" /><span className="flex-1">부장님·업장이신가요? 사업자회원으로 공고를 올려 보세요</span><Ic.Next size={15} />
          </Link>
        </section>
      )}

      <section className="px-4 pt-5 pb-8">
        <ul className="ol-list">
          {menus.map(([Icon, l, to]) => (
            <li key={l}><Link to={to} className="h-[56px] px-4 flex items-center gap-3 text-[15px]"><Icon size={20} className="text-[var(--ol-gold)]" /><span className="flex-1">{l}</span><Ic.Next size={16} className="text-[var(--ol-mute)]" /></Link></li>
          ))}
          {me.role === 'ADMIN' && <li><button onClick={() => nav('/admin')} className="w-full h-[56px] px-4 flex items-center gap-3 text-[15px]"><Ic.Shield size={20} className="text-[var(--ol-gold)]" /><span className="flex-1 text-left">관리자 화면</span><Ic.Next size={16} className="text-[var(--ol-mute)]" /></button></li>}
          {isBiz && <li><Link to="/business/shops" className="h-[56px] px-4 flex items-center gap-3 text-[15px]"><Ic.Store size={20} className="text-[var(--ol-gold)]" /><span className="flex-1">내 업장 관리</span><Ic.Next size={16} className="text-[var(--ol-mute)]" /></Link></li>}
        </ul>
      </section>
    </div>
  );
}

// ── 포인트 충전 ──────────────────────────────────────────────────────────────
interface Pkg { credits: number; krw: number; bonus?: number }
interface Log { id: string; type: string; amount: number; balanceAfter: number; note: string | null; createdAt: string }
interface Req { id: string; amount: number; status: string; depositorName: string | null; createdAt: string }
const LOG_LABEL: Record<string, string> = { RECHARGE: '충전', AD_BUY: '알 구매', ADMIN_ADJUST: '관리자 조정', REFUND: '환불', JUMP: '점프', BANNER: '배너', JOB_POST: '공고' };

export function MyPoints() {
  const { me, refresh } = useMe();
  const [tab, setTab] = useState(() => (new URLSearchParams(window.location.search).get('tab') === 'log' ? 'log' : 'charge'));
  const [pkgs, setPkgs] = useState<Pkg[]>([]);
  const [pick, setPick] = useState<Pkg | null>(null);
  const [depositor, setDepositor] = useState('');
  const [logs, setLogs] = useState<Log[]>([]);
  const [reqs, setReqs] = useState<Req[]>([]);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const isBiz = me?.role === 'BUSINESS' || me?.role === 'ADMIN';

  const load = () => {
    api.get('/credits/logs').then(r => setLogs(r.data)).catch(() => {});
    api.get('/credits/recharge').then(r => setReqs(r.data)).catch(() => {});
  };
  useEffect(() => { api.get('/credits/packages').then(r => { setPkgs(r.data); setPick(r.data[1] ?? r.data[0]); }).catch(() => {}); if (me) load(); refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!me) return <div><OlHeader back title="포인트 충전" /><LoginNeeded /></div>;

  async function request() {
    setErr('');
    if (!pick) return;
    if (!depositor.trim()) { setErr('입금자명을 적어 주세요'); return; }
    try { await api.post('/credits/recharge', { amount: pick.credits, depositorName: depositor.trim() }); setDone(true); load(); }
    catch (e) { setErr(errMsg(e)); }
  }

  return (
    <div>
      <OlHeader back title="포인트" />
      <div className="px-4 pt-4">
        <div className="ol-card-gold p-5 flex items-end justify-between">
          <div><p className="text-[12.5px] text-[var(--ol-sub)]">{ptLabel(me)}</p><p className="mt-1 ol-serif text-[30px] font-semibold ol-gold-text leading-none">{ptAmount(me)} P</p></div>
          <Ic.Coin size={34} className="text-[var(--ol-gold)]/60" />
        </div>
      </div>
      <div className="mt-4 border-b border-[var(--ol-line2)] flex">
        {([['charge', '충전하기'], ['log', '포인트 내역']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`relative flex-1 h-[48px] text-[14.5px] ${tab === k ? 'text-[var(--ol-gold)] font-semibold ol-tab-on' : 'text-[var(--ol-mute)]'}`}>{l}</button>
        ))}
      </div>
      {tab === 'charge' ? (
        me.oneline ? <Empty text="포인트 구매는 원라인 앱에서" sub="라운지 → 마켓 → 포인트 구매하기" />
        : !isBiz ? <Empty text="포인트 충전은 사업자회원 전용이에요" sub="부장·업장 회원으로 가입하면 알을 구매할 수 있어요" action={<Link to="/join/business" className="h-[44px] px-6 ol-btn-gold text-[14px] inline-flex items-center">사업자회원 가입</Link>} />
          : done ? (
            <div className="px-6 pt-12 pb-10 text-center ol-fade-in">
              <div className="mx-auto w-[72px] h-[72px] ol-tile-r border border-[var(--ol-gold)] flex items-center justify-center text-[var(--ol-gold)]"><Ic.Check size={34} /></div>
              <p className="mt-5 ol-serif-kr text-[19px] font-semibold">충전 신청이 접수됐어요</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--ol-sub)]">아래 계좌로 <b className="text-[var(--ol-gold)]">{pick?.krw.toLocaleString()}원</b>을 입금하시면<br />확인 후 포인트가 들어가요.</p>
              <BankBox />
              <button onClick={() => { setDone(false); setTab('log'); }} className="mt-6 h-[48px] px-8 ol-btn-line text-[14px]">신청 내역 보기</button>
            </div>
          ) : (
            <div className="px-4 pt-5 pb-10">
              <p className="text-[13px] font-semibold text-[var(--ol-sub)]">충전 금액</p>
              <div className="mt-2.5 space-y-2">
                {pkgs.map(p => (
                  <button key={p.credits} onClick={() => setPick(p)} className={`w-full h-[60px] px-4 rounded-[4px] border flex items-center justify-between ${pick?.credits === p.credits ? 'border-[var(--ol-gold)] bg-[var(--ol-gold)]/8' : 'border-[var(--ol-line2)] bg-[#131316]'}`}>
                    <span className="flex items-center gap-2">
                      <span className={`w-[20px] h-[20px] rounded-full border flex items-center justify-center ${pick?.credits === p.credits ? 'border-[var(--ol-gold)]' : 'border-[var(--ol-mute)]'}`}>{pick?.credits === p.credits && <span className="w-[10px] h-[10px] rounded-full bg-[var(--ol-gold)]" />}</span>
                      <b className="text-[16px] font-semibold">{P(p.credits)}</b>
                      {p.bonus && <span className="h-[20px] px-1.5 rounded bg-[var(--ol-gold)]/15 text-[11px] font-bold text-[var(--ol-gold)] flex items-center">+{p.bonus.toLocaleString()} 보너스</span>}
                    </span>
                    <span className="text-[14px] text-[var(--ol-sub)]">{p.krw.toLocaleString()}원</span>
                  </button>
                ))}
              </div>
              <div className="mt-6"><Field label="입금자명"><input className="ol-input" value={depositor} onChange={e => setDepositor(e.target.value)} maxLength={20} placeholder="입금하실 분 이름" /></Field></div>
              <p className="mt-3 text-[12px] leading-relaxed text-[var(--ol-mute)]">무통장 입금 확인 후 포인트가 충전돼요. 충전한 포인트는 알(광고) 구매에 쓰이며, 사용하지 않은 포인트는 고객센터로 환불을 요청할 수 있어요.</p>
              {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
              <button onClick={request} className="mt-6 w-full h-[56px] ol-btn-gold text-[16px]">{pick ? `${pick.krw.toLocaleString()}원 충전 신청` : '충전 신청'}</button>
            </div>
          )
      ) : (
        <div className="px-4 pt-3 pb-10">
          {reqs.filter(r => r.status === 'PENDING').map(r => (
            <div key={r.id} className="py-3.5 border-b border-[var(--ol-line2)] flex items-center justify-between">
              <div><p className="text-[14.5px]">충전 신청 <span className="text-[12px] text-[#c9b48a] ml-1">입금 확인중</span></p><p className="text-[12px] text-[var(--ol-mute)] mt-0.5">{ago(r.createdAt)} · {r.depositorName}</p></div>
              <b className="text-[15px] text-[var(--ol-sub)]">+{P(r.amount)}</b>
            </div>
          ))}
          {logs.length === 0 && !reqs.some(r => r.status === 'PENDING') ? <Empty text="포인트 내역이 없어요" /> : logs.map(l => (
            <div key={l.id} className="py-3.5 border-b border-[var(--ol-line2)] flex items-center justify-between">
              <div><p className="text-[14.5px]">{l.note || LOG_LABEL[l.type] || l.type}</p><p className="text-[12px] text-[var(--ol-mute)] mt-0.5">{ago(l.createdAt)} · 잔액 {P(l.balanceAfter)}</p></div>
              <b className={`text-[15px] ${l.amount >= 0 ? 'text-[var(--ol-gold)]' : 'text-[var(--ol-text)]'}`}>{l.amount >= 0 ? '+' : ''}{P(l.amount)}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BankBox() {
  // 입금 계좌는 아직 관리자 설정이 없어 담당자가 따로 안내
  return <div className="mt-6 ol-card p-4 text-left text-[13.5px] text-[var(--ol-sub)]">입금 계좌는 담당자가 가입하신 연락처로 문자 안내해 드려요.</div>;
}

// ── 알 구매 ──────────────────────────────────────────────────────────────────
interface AdItem { key: string; label: string; days: number; cost: number; kind: 'AD' | 'REC'; badge?: string }

export function MyAds() {
  const { me, refresh } = useMe();
  const nav = useNavigate();
  const [items, setItems] = useState<AdItem[]>([]);
  const [mgr, setMgr] = useState<{ adUntil: string | null; recommendUntil: string | null } | null | undefined>(undefined);
  const [confirm, setConfirm] = useState<AdItem | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState('');
  useEffect(() => {
    api.get('/managers/ad-items').then(r => setItems(r.data)).catch(() => {});
    api.get('/managers/me').then(r => setMgr(r.data)).catch(() => setMgr(null));
  }, []);
  if (!me) return <div><OlHeader back title="알구매하기" /><LoginNeeded /></div>;
  if (me.role === 'USER') return <div><OlHeader back title="알구매하기" /><Empty text="알 구매는 사업자회원 전용이에요" action={<Link to="/join/business" className="h-[44px] px-6 ol-btn-gold text-[14px] inline-flex items-center">사업자회원 가입</Link>} /></div>;
  const bal = me.creditBalance?.amount ?? 0;
  const until = (iso: string | null | undefined) => (iso && new Date(iso) > new Date() ? new Date(iso).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) + '까지' : '꺼짐');

  async function buy() {
    if (!confirm) return;
    setErr(''); setBusy(true);
    try {
      const r = await api.post('/managers/me/buy', { item: confirm.key });
      setOk(`${confirm.label} 적용 · ${new Date(r.data.endsAt).toLocaleDateString('ko-KR')}까지`);
      setConfirm(null); await refresh();
      api.get('/managers/me').then(x => setMgr(x.data)).catch(() => {});
    } catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <OlHeader back title="알구매하기" />
      <div className="px-4 pt-4">
        <div className="ol-card-gold p-4 grid grid-cols-3 text-center divide-x divide-[var(--ol-line2)]">
          <div><p className="text-[11.5px] text-[var(--ol-sub)]">보유 포인트</p><p className="mt-1 text-[15px] font-semibold text-[var(--ol-gold)]">{bal.toLocaleString()}</p></div>
          <div><p className="text-[11.5px] text-[var(--ol-sub)]">부장 노출</p><p className="mt-1 text-[13.5px] font-semibold">{until(mgr?.adUntil)}</p></div>
          <div><p className="text-[11.5px] text-[var(--ol-sub)]">추천 부장</p><p className="mt-1 text-[13.5px] font-semibold">{until(mgr?.recommendUntil)}</p></div>
        </div>
        {mgr === null && (
          <Link to="/my/manager" className="mt-3 px-4 py-3 rounded-[4px] border border-[#ff8a7a]/40 bg-[#ff8a7a]/5 text-[13.5px] text-[#ffb3a8] flex items-center gap-2"><Ic.Info size={18} />먼저 공고를 등록해야 알을 쓸 수 있어요<Ic.Next size={15} className="ml-auto" /></Link>
        )}
        {ok && <p className="mt-3 px-4 py-3 rounded-[4px] bg-[var(--ol-green)]/10 border border-[var(--ol-green)]/30 text-[13.5px] text-[var(--ol-green)]">{ok}</p>}
      </div>
      <div className="px-4 pt-6 pb-10 space-y-3">
        {(['AD', 'REC'] as const).map(kind => (
          <div key={kind}>
            <p className="mt-2 mb-2.5 text-[13px] font-semibold text-[var(--ol-sub)]">{kind === 'AD' ? '부장 리스트 노출' : '추천 부장 (맨 위 · 추천 탭)'}</p>
            <div className="ol-list">
              {items.filter(i => i.kind === kind).map(i => (
                <div key={i.key} className="py-4 flex items-center gap-3">
                  <span className="w-[46px] h-[46px] ol-tile-r border border-[var(--ol-gold)]/25 flex items-center justify-center text-[var(--ol-gold)]">{kind === 'AD' ? <Ic.Egg size={22} /> : <Ic.Crown size={22} />}</span>
                  <div className="flex-1">
                    <p className="flex items-center gap-1.5 text-[15px] font-semibold">{i.label}{i.badge && <span className="h-[18px] px-1.5 rounded bg-[var(--ol-gold)] text-black text-[10.5px] font-bold flex items-center">{i.badge}</span>}</p>
                    <p className="text-[13px] text-[var(--ol-gold)] mt-0.5">{i.cost.toLocaleString()} P</p>
                  </div>
                  <button disabled={mgr === null} onClick={() => { setErr(''); setConfirm(i); }} className="h-[38px] px-4 ol-btn-gold text-[13.5px]">구매</button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="알 구매">
        {confirm && (
          <div>
            <div className="ol-card p-4 space-y-2 text-[14px]">
              <p className="flex justify-between"><span className="text-[var(--ol-sub)]">상품</span><b>{confirm.label}</b></p>
              <p className="flex justify-between"><span className="text-[var(--ol-sub)]">차감 포인트</span><b className="text-[var(--ol-gold)]">{confirm.cost.toLocaleString()} P</b></p>
              <p className="flex justify-between"><span className="text-[var(--ol-sub)]">구매 후 잔액</span><b>{(bal - confirm.cost).toLocaleString()} P</b></p>
            </div>
            <p className="mt-3 text-[12px] text-[var(--ol-mute)]">이미 노출 중이면 남은 기간 뒤로 이어서 늘어나요.</p>
            {err && <p className="mt-3 text-[13px] text-[#ff8a7a]">{err}</p>}
            {bal < confirm.cost ? (
              <button onClick={() => nav('/my/points')} className="mt-5 w-full h-[54px] ol-btn-gold text-[16px]">포인트 충전하러 가기</button>
            ) : (
              <button disabled={busy} onClick={buy} className="mt-5 w-full h-[54px] ol-btn-gold text-[16px]">{busy ? '구매 중…' : `${confirm.cost.toLocaleString()} P 결제`}</button>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}

// ── 공고 등록 (부장 광고 페이지) ────────────────────────────────────────────
export function MyManagerForm() {
  const { me } = useMe();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', phone: '', kakaoId: '', headline: '', intro: '', areas: '', status: 'AVAILABLE', photoUrl: '' });
  const [shopIds, setShopIds] = useState<string[]>([]);
  const [shops, setShops] = useState<ShopCardData[]>([]);
  const [shopQ, setShopQ] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [exists, setExists] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/managers/me').then(r => {
      const m = r.data;
      if (m) {
        setExists(true);
        setF({ name: m.name, phone: m.phone, kakaoId: m.kakaoId ?? '', headline: m.headline, intro: m.intro, areas: m.areas.join(', '), status: m.status, photoUrl: m.photoUrl ?? '' });
        setShopIds(m.shopIds ?? []);
      } else if (me) {
        const bp = me.businessProfile as { managerName?: string; contactNumber?: string } | undefined;
        setF(x => ({ ...x, name: bp?.managerName ? (bp.managerName.endsWith('부장') ? bp.managerName : `${bp.managerName.slice(0, 1)}부장`) : '', phone: bp?.contactNumber ?? '' }));
      }
    }).catch(() => {}).finally(() => setLoaded(true));
    api.get('/shops?limit=300').then(r => setShops(r.data.shops)).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!me) return <div><OlHeader back title="공고등록하기" /><LoginNeeded /></div>;
  if (me.role === 'USER') return <div><OlHeader back title="공고등록하기" /><Empty text="공고 등록은 사업자회원 전용이에요" action={<Link to="/join/business" className="h-[44px] px-6 ol-btn-gold text-[14px] inline-flex items-center">사업자회원 가입</Link>} /></div>;

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));
  async function upload(file: File) {
    const fd = new FormData(); fd.append('image', file);
    try { const r = await api.post('/community/upload', fd); setF(x => ({ ...x, photoUrl: r.data.url })); }
    catch (e) { setErr(errMsg(e, '사진을 올리지 못했어요')); }
  }
  async function save() {
    setErr(''); setBusy(true);
    try {
      await api.put('/managers/me', { ...f, areas: f.areas.split(/[,\s]+/).filter(Boolean), shopIds });
      nav(exists ? '/my' : '/my/ads', { replace: true });
    } catch (e) { setErr(errMsg(e)); }
    finally { setBusy(false); }
  }
  const found = shopQ.trim() ? shops.filter(s => s.name.includes(shopQ.trim()) && !shopIds.includes(s.id)).slice(0, 6) : [];

  return (
    <div>
      <OlHeader back title={exists ? '내 공고 수정' : '공고등록하기'} />
      {!loaded ? <div className="m-5 h-[300px] rounded-[4px] bg-[#141417] animate-pulse" /> : (
        <div className="px-5 pt-5 pb-12 space-y-5">
          <p className="text-[13px] leading-relaxed text-[var(--ol-sub)]">부장 리스트에 보일 내 광고 페이지예요. 등록 후 <b className="text-[var(--ol-gold)]">알</b>을 구매하면 노출이 시작돼요.</p>
          <div className="flex items-center gap-4">
            <label className="relative w-[96px] h-[116px] rounded-[4px] overflow-hidden border border-dashed border-[var(--ol-line)] flex items-center justify-center cursor-pointer flex-shrink-0">
              {f.photoUrl ? <img src={f.photoUrl} alt="" className="w-full h-full object-cover" /> : <span className="text-[12px] text-[var(--ol-gold)] flex flex-col items-center gap-1"><Ic.Plus size={22} />프로필 사진</span>}
              <input type="file" accept="image/*" className="hidden" onChange={e => { const x = e.target.files?.[0]; if (x) upload(x); e.target.value = ''; }} />
            </label>
            <div className="flex-1 space-y-3">
              <input className="ol-input" value={f.name} onChange={set('name')} maxLength={12} placeholder="이름 (예: 김부장)" />
              <div className="grid grid-cols-3 gap-1.5">
                {([['AVAILABLE', '상담 가능'], ['BUSY', '자리 확인중'], ['OFF', '상담 종료']] as const).map(([k, l]) => (
                  <button key={k} onClick={() => setF(x => ({ ...x, status: k }))} className={`h-[38px] rounded-[4px] text-[12px] border ${f.status === k ? 'border-[var(--ol-gold)] text-[var(--ol-gold)] bg-[var(--ol-gold)]/10' : 'border-[var(--ol-line2)] text-[var(--ol-sub)]'}`}>{l}</button>
                ))}
              </div>
            </div>
          </div>
          <Field label="연락처" hint="손님이 '문의하기'를 누르면 보여요"><input className="ol-input" inputMode="tel" value={f.phone} onChange={set('phone')} maxLength={13} placeholder="010-0000-0000" /></Field>
          <Field label="카카오톡 ID (선택)"><input className="ol-input" value={f.kakaoId} onChange={set('kakaoId')} maxLength={30} /></Field>
          <Field label="활동 지역" hint="쉼표로 구분 · 최대 5곳"><input className="ol-input" value={f.areas} onChange={set('areas')} placeholder="강남, 역삼, 논현" /></Field>
          <Field label="담당 업장">
            <div className="flex flex-wrap gap-2 mb-2">
              {shopIds.map(id => {
                const s = shops.find(x => x.id === id);
                return <button key={id} onClick={() => setShopIds(a => a.filter(x => x !== id))} className="h-[34px] px-3 rounded-[4px] border border-[var(--ol-gold)]/50 text-[13px] text-[var(--ol-gold)] flex items-center gap-1">{s?.name ?? '업장'}<Ic.Close size={13} /></button>;
              })}
            </div>
            <input className="ol-input" value={shopQ} onChange={e => setShopQ(e.target.value)} placeholder="업장 이름으로 찾기" />
            {found.length > 0 && (
              <ul className="mt-1 ol-list">
                {found.map(s => <li key={s.id}><button onClick={() => { setShopIds(a => [...a, s.id].slice(0, 10)); setShopQ(''); }} className="w-full px-4 py-3 text-left text-[14px] flex justify-between">{s.name}<span className="text-[12px] text-[var(--ol-mute)]">{s.area}</span></button></li>)}
              </ul>
            )}
          </Field>
          <Field label="한 줄 소개"><input className="ol-input" value={f.headline} onChange={set('headline')} maxLength={60} placeholder="강남 하이퍼 10년차, 정찰제로 안내합니다" /></Field>
          <Field label="상세 소개"><textarea className="ol-input" rows={6} value={f.intro} onChange={set('intro')} maxLength={1000} placeholder="경력, 담당 업장 특징, 예약 방법 등을 적어 주세요" /></Field>
          {err && <p className="text-[13px] text-[#ff8a7a]">{err}</p>}
          <button disabled={busy} onClick={save} className="w-full h-[56px] ol-btn-gold text-[16px]">{busy ? '저장 중…' : exists ? '저장하기' : '등록하고 알 구매하기'}</button>
        </div>
      )}
    </div>
  );
}

// ── 구매 내역 · 관심 업장 · 멤버십 · 계정 설정 ─────────────────────────────
export function MyPurchases() {
  const [rows, setRows] = useState<{ id: string; label: string; cost: number; startsAt: string; endsAt: string; createdAt: string }[] | null>(null);
  useEffect(() => { api.get('/managers/me/purchases').then(r => setRows(r.data)).catch(() => setRows([])); }, []);
  const d = (s: string) => new Date(s).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
  return (
    <div>
      <OlHeader back title="구매 내역" />
      <div className="px-4 pt-2 pb-10">
        {rows == null ? <div className="h-[200px] mt-3 rounded-[4px] bg-[#141417] animate-pulse" /> : rows.length === 0 ? <Empty text="구매 내역이 없어요" action={<Link to="/my/ads" className="h-[44px] px-6 ol-btn-gold text-[14px] inline-flex items-center">알구매하기</Link>} /> : rows.map(r => (
          <div key={r.id} className="py-4 border-b border-[var(--ol-line2)] flex items-center justify-between">
            <div><p className="text-[15px]">{r.label}</p><p className="text-[12px] text-[var(--ol-mute)] mt-0.5">{d(r.startsAt)} ~ {d(r.endsAt)} · {ago(r.createdAt)} 구매</p></div>
            <b className="text-[15px]">-{r.cost.toLocaleString()} P</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MyFavs() {
  const [list, setList] = useState<ShopCardData[] | null>(null);
  const load = () => api.get('/shops/my/favorites').then(r => setList(r.data)).catch(() => setList([]));
  useEffect(() => { load(); }, []);
  async function un(id: string) { setList(l => (l ?? []).filter(s => s.id !== id)); await api.post(`/shops/${id}/favorite`).catch(load); }
  return (
    <div>
      <OlHeader back title="관심 업장" />
      <div className="px-4 pt-2 pb-10 ol-list">
        {list == null ? <div className="my-4 ol-card h-[280px] animate-pulse" /> : list.length === 0 ? <Empty text="담아 둔 업장이 없어요" action={<Link to="/partners" className="h-[44px] px-6 ol-btn-gold text-[14px] inline-flex items-center">제휴업체 보기</Link>} />
          : list.map(s => <PartnerCard key={s.id} s={s} fav onFav={() => un(s.id)} />)}
      </div>
    </div>
  );
}

export function MyMembership() {
  const [d, setD] = useState<{ tier: string | null; until: string | null; applications: { id: string; tier: string; status: string; createdAt: string }[] } | null>(null);
  useEffect(() => { api.get('/membership/mine').then(r => setD(r.data)).catch(() => setD({ tier: null, until: null, applications: [] })); }, []);
  const ST: Record<string, string> = { PENDING: '접수', CONTACTED: '상담 중', APPROVED: '승인', REJECTED: '반려' };
  return (
    <div>
      <OlHeader back title="멤버십" />
      <div className="px-4 pt-5 pb-10">
        <div className="ol-card-gold p-5">
          <p className="text-[12.5px] text-[var(--ol-sub)]">내 멤버십</p>
          <p className="mt-1 ol-serif text-[28px] font-semibold tracking-[.1em] ol-gold-text">{d?.tier ?? 'NONE'}</p>
          {d?.until && <p className="text-[13px] text-[var(--ol-sub)]">{new Date(d.until).toLocaleDateString('ko-KR')}까지</p>}
          {!d?.tier && <Link to="/vip/apply/GOLD" className="mt-4 h-[46px] ol-btn-gold text-[14px] flex items-center justify-center">멤버십 신청하기</Link>}
        </div>
        <p className="mt-7 text-[13px] font-semibold text-[var(--ol-sub)]">신청 내역</p>
        {(d?.applications ?? []).length === 0 ? <p className="py-8 text-center text-[13px] text-[var(--ol-mute)]">신청 내역이 없어요</p> : d!.applications.map(a => (
          <div key={a.id} className="py-3.5 border-b border-[var(--ol-line2)] flex justify-between text-[14.5px]">
            <span className="flex items-center gap-2"><VipBadge tier={a.tier === 'TRIAL' ? '체험' : a.tier} />{ago(a.createdAt)}</span>
            <span className={a.status === 'APPROVED' ? 'text-[var(--ol-gold)]' : 'text-[var(--ol-sub)]'}>{ST[a.status] ?? a.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MySettings() {
  const { me, logout, refresh } = useMe();
  const nav = useNavigate();
  const [nick, setNick] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => { setNick(me?.nickname ?? ''); }, [me?.nickname]);
  if (!me) return <div><OlHeader back title="계정 설정" /><LoginNeeded /></div>;
  async function saveNick() {
    setMsg('');
    try { await api.patch('/community/me', { nickname: nick.trim() }); await refresh(); setMsg('저장했어요'); }
    catch (e) { setMsg(errMsg(e)); }
  }
  return (
    <div>
      <OlHeader back title="계정 설정" />
      <div className="px-5 pt-5 pb-10 space-y-6">
        <div className="ol-list text-[14.5px]">
          <p className="px-4 py-3.5 flex justify-between"><span className="text-[var(--ol-sub)]">아이디</span>{loginId(me.email)}</p>
          <p className="px-4 py-3.5 flex justify-between"><span className="text-[var(--ol-sub)]">회원 구분</span>{me.role === 'BUSINESS' ? '사업자회원' : me.role === 'ADMIN' ? '관리자' : '개인회원'}</p>
          <p className="px-4 py-3.5 flex justify-between"><span className="text-[var(--ol-sub)]">성인 인증</span>{me.adultVerifiedAt ? <span className="text-[var(--ol-green)]">완료</span> : <Link to="/partners" className="text-[var(--ol-gold)]">인증하기</Link>}</p>
        </div>
        <Field label="닉네임 (커뮤니티에 보이는 이름)">
          <div className="flex gap-2"><input className="ol-input flex-1" value={nick} onChange={e => setNick(e.target.value)} maxLength={20} /><button onClick={saveNick} className="h-[52px] px-5 ol-btn-line text-[14px]">저장</button></div>
        </Field>
        {msg && <p className="text-[13px] text-[var(--ol-sub)]">{msg}</p>}
        <button onClick={() => { logout(); nav('/'); }} className="w-full h-[52px] rounded-[4px] border border-[var(--ol-line2)] text-[15px] text-[var(--ol-sub)] flex items-center justify-center gap-2"><Ic.Logout size={18} />로그아웃</button>
      </div>
    </div>
  );
}
