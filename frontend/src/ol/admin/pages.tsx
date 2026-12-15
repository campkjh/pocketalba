// 밤의천하 어드민 화면들: 현황 · 멤버십 신청 · 회원 · 제휴업장 · 부장 · 커뮤니티 · 예약 · 광고 매출
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { zoneOf } from '../pages/Partners';
import {
  AdminShell, Badge, Btn, Card, Filters, Modal, Row, SearchBox, Seg, Stat, Table,
  act, dayInput, dt, fromDayInput, inputCls, tel, useAdminList, userName, won,
} from './kit';

const TIER_TONE: Record<string, string> = { GOLD: 'gold', BLACK: 'gray', SIGNATURE: 'blue', TRIAL: 'green' };
const TIER_KO: Record<string, string> = { GOLD: 'GOLD', BLACK: 'BLACK', SIGNATURE: 'SIGNATURE', TRIAL: '체험' };
const isPaid = (u: { membershipTier: string | null; membershipUntil: string | null }) =>
  !!u.membershipTier && (!u.membershipUntil || new Date(u.membershipUntil) > new Date());
const daysLeft = (iso: string | null) => (iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86400e3) : null);

// ── 현황 ─────────────────────────────────────────────────────────────────────
interface Stats {
  users: number; usersNew: number; business: number; paid: number; tiers: Record<string, number>;
  appsPending: number; appsWeek: number; shopsPending: number; shopsLive: number; premium: number;
  managersLive: number; managersAll: number; postsDay: number; reportsOpen: number; resvToday: number; resvPending: number;
  adsWeek: { sum: number; count: number };
  recentApps: { id: string; tier: string; name: string; status: string; createdAt: string }[];
  recentUsers: { id: string; nickname: string | null; email: string; role: string; membershipTier: string | null; createdAt: string }[];
}
export function AdminHome() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => { api.get('/admin/ol/stats').then(r => setS(r.data)); }, []);
  const v = (n?: number) => (s ? won(n ?? 0) : '–');
  return (
    <AdminShell title="현황" sub={new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="처리할 멤버십 신청" value={v(s?.appsPending)} sub={s ? `이번 주 신청 ${s.appsWeek}건` : ''} to="/admin/membership" warn={!!s?.appsPending} />
        <Stat label="유료 멤버십 회원" value={v(s?.paid)} sub={s ? `GOLD ${s.tiers.GOLD ?? 0} · BLACK ${s.tiers.BLACK ?? 0} · SIG ${s.tiers.SIGNATURE ?? 0}` : ''} to="/admin/members?tier=PAID" />
        <Stat label="전체 회원" value={v(s?.users)} sub={s ? `이번 주 +${s.usersNew} · 부장 ${s.business}` : ''} to="/admin/members" />
        <Stat label="승인 대기 업장" value={v(s?.shopsPending)} sub={s ? `노출 ${s.shopsLive} · 추천 ${s.premium}` : ''} to="/admin/partners?status=PENDING" warn={!!s?.shopsPending} />
        <Stat label="노출 중인 부장" value={v(s?.managersLive)} sub={s ? `등록 ${s.managersAll}명` : ''} to="/admin/managers" />
        <Stat label="신고된 글" value={v(s?.reportsOpen)} sub={s ? `오늘 새 글 ${s.postsDay}` : ''} to="/admin/community?reported=1" warn={!!s?.reportsOpen} />
        <Stat label="오늘 예약" value={v(s?.resvToday)} sub={s ? `확정 대기 ${s.resvPending}` : ''} to="/admin/reservations" />
        <Stat label="이번 주 광고 매출(알)" value={v(s?.adsWeek.sum)} sub={s ? `${s.adsWeek.count}건` : ''} to="/admin/ads" />
      </div>
      <div className="mt-6 grid lg:grid-cols-2 gap-3">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3"><h2 className="text-[15px] font-semibold">최근 멤버십 신청</h2><Link to="/admin/membership" className="text-[12.5px] text-[var(--ol-gold)]">전체</Link></div>
          {s?.recentApps.length === 0 && <p className="py-6 text-center text-[13px] text-[var(--ol-mute)]">아직 없어요</p>}
          <ul className="divide-y divide-white/[.05]">
            {s?.recentApps.map(a => (
              <li key={a.id} className="py-2.5 flex items-center gap-3 text-[14px]">
                <Badge tone={TIER_TONE[a.tier]}>{TIER_KO[a.tier] ?? a.tier}</Badge>
                <span className="flex-1">{a.name}</span>
                <AppStatus s={a.status} />
                <span className="text-[12px] text-[var(--ol-mute)] w-[70px] text-right">{dt(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3"><h2 className="text-[15px] font-semibold">새로 가입한 회원</h2><Link to="/admin/members" className="text-[12.5px] text-[var(--ol-gold)]">전체</Link></div>
          <ul className="divide-y divide-white/[.05]">
            {s?.recentUsers.map(u => (
              <li key={u.id} className="py-2.5 flex items-center gap-3 text-[14px]">
                <span className="flex-1 truncate">{userName(u)}</span>
                <RoleBadge role={u.role} />
                {u.membershipTier && <Badge tone={TIER_TONE[u.membershipTier]}>{u.membershipTier}</Badge>}
                <span className="text-[12px] text-[var(--ol-mute)] w-[70px] text-right">{dt(u.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AdminShell>
  );
}

const RoleBadge = ({ role }: { role: string }) =>
  role === 'ADMIN' ? <Badge tone="red">관리자</Badge> : role === 'BUSINESS' ? <Badge tone="blue">부장</Badge> : <Badge>회원</Badge>;
const APP_ST: Record<string, [string, string]> = { PENDING: ['접수', 'gold'], CONTACTED: ['상담 중', 'blue'], APPROVED: ['승인', 'green'], REJECTED: ['반려', 'red'] };
const AppStatus = ({ s }: { s: string }) => <Badge tone={APP_ST[s]?.[1]}>{APP_ST[s]?.[0] ?? s}</Badge>;
const qs = (o: Record<string, string>) => { const p = new URLSearchParams(Object.entries(o).filter(([, v]) => v)); const t = p.toString(); return t ? `?${t}` : ''; };
const useQ = (k: string) => new URLSearchParams(window.location.search).get(k) ?? '';

// ── 멤버십 신청 ──────────────────────────────────────────────────────────────
interface App {
  id: string; tier: string; name: string; phone: string; company: string | null; memo: string | null;
  status: string; adminNote: string | null; createdAt: string;
  user: { id: string; nickname: string | null; email: string; membershipTier: string | null } | null;
}
export function AdminApplications() {
  const [status, setStatus] = useState('');
  const { rows, load } = useAdminList<App>(`/membership/admin${qs({ status })}`);
  const [edit, setEdit] = useState<App | null>(null);
  const [next, setNext] = useState('CONTACTED');
  const [note, setNote] = useState('');
  const [months, setMonths] = useState('12');
  const open = (a: App, st: string) => { setEdit(a); setNext(st); setNote(a.adminNote ?? ''); setMonths('12'); };
  async function save() {
    if (!edit) return;
    if (await act(api.patch(`/membership/admin/${edit.id}`, { status: next, adminNote: note, months: Number(months) }), next === 'APPROVED' ? '승인했어요' : '저장했어요')) { setEdit(null); load(); }
  }
  return (
    <AdminShell title="멤버십 신청" sub="상담 → 승인하면 로그인 회원에게 바로 등급이 붙어요">
      <Filters>
        <Seg value={status} onChange={setStatus} items={[['', '전체'], ['PENDING', '접수'], ['CONTACTED', '상담 중'], ['APPROVED', '승인'], ['REJECTED', '반려']]} />
      </Filters>
      <Table head={['신청일', '상품', '성함', '연락처', '회사', '요청 내용', '회원', '상태', '']} loading={!rows} empty={rows?.length === 0}>
        {rows?.map(a => (
          <tr key={a.id}>
            <td className="whitespace-nowrap text-[var(--ol-sub)]">{dt(a.createdAt, true)}</td>
            <td><Badge tone={TIER_TONE[a.tier]}>{TIER_KO[a.tier] ?? a.tier}</Badge></td>
            <td className="whitespace-nowrap font-medium">{a.name}</td>
            <td className="whitespace-nowrap"><a href={`tel:${a.phone}`} className="text-[var(--ol-gold3)]">{tel(a.phone)}</a></td>
            <td className="text-[var(--ol-sub)]">{a.company ?? '-'}</td>
            <td className="max-w-[260px] whitespace-pre-line text-[var(--ol-sub)]">{a.memo ?? '-'}{a.adminNote && <p className="mt-1 text-[12px] text-[var(--ol-gold)]/80">메모 · {a.adminNote}</p>}</td>
            <td className="whitespace-nowrap">{a.user ? <>{userName(a.user)}{a.user.membershipTier && <span className="ml-1 text-[12px] text-[var(--ol-mute)]">({a.user.membershipTier})</span>}</> : <span className="text-[var(--ol-mute)]">비회원</span>}</td>
            <td><AppStatus s={a.status} /></td>
            <td className="whitespace-nowrap space-x-1">
              {a.status === 'PENDING' && <Btn small onClick={() => open(a, 'CONTACTED')}>상담 중</Btn>}
              {a.status !== 'APPROVED' && <Btn small tone="gold" onClick={() => open(a, 'APPROVED')}>승인</Btn>}
              {a.status !== 'APPROVED' && a.status !== 'REJECTED' && <Btn small tone="red" onClick={() => open(a, 'REJECTED')}>반려</Btn>}
              {a.status === 'APPROVED' && <Btn small tone="ghost" onClick={() => open(a, 'APPROVED')}>메모</Btn>}
            </td>
          </tr>
        ))}
      </Table>
      <Modal open={!!edit} title={`${edit?.name ?? ''} · ${APP_ST[next]?.[0]}`} onClose={() => setEdit(null)}
        foot={<><Btn tone="ghost" onClick={() => setEdit(null)}>닫기</Btn><Btn tone={next === 'REJECTED' ? 'red' : 'gold'} onClick={save}>{APP_ST[next]?.[0]}로 저장</Btn></>}>
        {edit && <>
          <Row label="상품"><Badge tone={TIER_TONE[edit.tier]}>{TIER_KO[edit.tier] ?? edit.tier}</Badge></Row>
          <Row label="연락처">{tel(edit.phone)}</Row>
          {next === 'APPROVED' && edit.tier !== 'TRIAL' && (
            edit.user
              ? <Row label="멤버십 기간"><select value={months} onChange={e => setMonths(e.target.value)} className={inputCls}>{[1, 3, 6, 12, 24].map(m => <option key={m} value={m}>{m}개월</option>)}</select>
                  <p className="mt-1.5 text-[12px] text-[var(--ol-mute)]">{userName(edit.user)} 님 계정에 {edit.tier} 등급이 바로 붙어요</p></Row>
              : <p className="mb-2 text-[13px] text-[#ffb59f]">비회원 신청이라 등급이 자동으로 붙지 않아요. 가입 후 [회원]에서 등급을 직접 넣어 주세요.</p>
          )}
          <Row label="메모"><textarea value={note} onChange={e => setNote(e.target.value)} rows={3} className={`${inputCls} h-auto py-2`} placeholder="상담 내용 등" /></Row>
        </>}
      </Modal>
    </AdminShell>
  );
}

// ── 회원 ─────────────────────────────────────────────────────────────────────
interface Member {
  id: string; role: string; email: string; nickname: string | null; phone: string | null; birthDate: string | null; adultVerifiedAt: string | null;
  membershipTier: string | null; membershipUntil: string | null; isActive: boolean; createdAt: string; kakao: boolean; points: number;
  managerProfile: { id: string; name: string } | null; _count: { communityPosts: number; reservations: number; shops: number };
}
export function AdminMembers() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [tier, setTier] = useState(useQ('tier'));
  const [role, setRole] = useState('');
  const { rows, load } = useAdminList<Member>(`/admin/ol/users${qs({ q, tier, role })}`);
  const [edit, setEdit] = useState<Member | null>(null);
  const [f, setF] = useState({ role: 'USER', tier: '', until: '', active: true });
  const open = (u: Member) => { setEdit(u); setF({ role: u.role, tier: u.membershipTier ?? '', until: dayInput(u.membershipUntil), active: u.isActive }); };
  const addMonths = (m: number) => {
    const base = f.until && new Date(f.until) > new Date() ? new Date(f.until) : new Date();
    base.setMonth(base.getMonth() + m);
    setF(x => ({ ...x, until: base.toISOString().slice(0, 10), tier: x.tier || 'GOLD' }));
  };
  async function save() {
    if (!edit) return;
    const body = { role: f.role, isActive: f.active, membershipTier: f.tier || null, membershipUntil: f.tier ? fromDayInput(f.until) : null };
    if (await act(api.patch(`/admin/ol/users/${edit.id}`, body), '저장했어요')) { setEdit(null); load(); }
  }
  return (
    <AdminShell title="회원" sub="멤버십 등급·기간, 부장·관리자 권한, 이용 정지">
      <Filters>
        <SearchBox value={q} onChange={setQ} placeholder="닉네임·이메일·전화" />
        <Seg value={tier} onChange={setTier} items={[['', '전체 등급'], ['PAID', '유료 회원'], ['GOLD', 'GOLD'], ['BLACK', 'BLACK'], ['SIGNATURE', 'SIGNATURE'], ['NONE', '일반']]} />
        <Seg value={role} onChange={setRole} items={[['', '전체'], ['USER', '회원'], ['BUSINESS', '부장'], ['ADMIN', '관리자']]} />
      </Filters>
      <Table head={['회원', '구분', '멤버십', '남은 기간', '연락처', '활동', '가입일', '']} loading={!rows} empty={rows?.length === 0}>
        {rows?.map(u => {
          const d = daysLeft(u.membershipUntil);
          return (
            <tr key={u.id} className={u.isActive ? '' : 'opacity-50'}>
              <td className="min-w-[180px]">
                <p className="font-medium">{userName(u)}{!u.isActive && <span className="ml-2"><Badge tone="red">정지</Badge></span>}</p>
                <p className="text-[12px] text-[var(--ol-mute)]">{u.kakao ? '카카오 로그인' : u.email}</p>
              </td>
              <td><RoleBadge role={u.role} /></td>
              <td>{u.membershipTier ? <Badge tone={isPaid(u) ? TIER_TONE[u.membershipTier] : 'gray'}>{u.membershipTier}{!isPaid(u) && ' · 만료'}</Badge> : <span className="text-[var(--ol-mute)]">-</span>}</td>
              <td className="whitespace-nowrap">{u.membershipTier ? (u.membershipUntil ? <span className={d != null && d <= 14 ? 'text-[#ffb59f]' : ''}>{dt(u.membershipUntil)}{d != null && d > 0 && <span className="ml-1 text-[12px] text-[var(--ol-mute)]">D-{d}</span>}</span> : '무기한') : '-'}</td>
              <td className="whitespace-nowrap text-[var(--ol-sub)]">{tel(u.phone)}</td>
              <td className="whitespace-nowrap text-[12.5px] text-[var(--ol-sub)]">글 {u._count.communityPosts} · 예약 {u._count.reservations}{u.managerProfile && ` · ${u.managerProfile.name}`}</td>
              <td className="whitespace-nowrap text-[var(--ol-sub)]">{dt(u.createdAt)}</td>
              <td><Btn small onClick={() => open(u)}>고치기</Btn></td>
            </tr>
          );
        })}
      </Table>
      <Modal open={!!edit} title={edit ? userName(edit) : ''} onClose={() => setEdit(null)}
        foot={<><Btn tone="ghost" onClick={() => setEdit(null)}>닫기</Btn><Btn tone="gold" onClick={save}>저장</Btn></>}>
        {edit && <>
          <Row label="계정">{edit.kakao ? '카카오 로그인' : edit.email}</Row>
          <Row label="성인 확인">{edit.adultVerifiedAt ? `확인됨 (${dt(edit.adultVerifiedAt)})` : '안 됨'}{edit.birthDate && <span className="ml-2 text-[var(--ol-mute)]">{edit.birthDate}</span>}</Row>
          <Row label="포인트">{won(edit.points)} 알</Row>
          <div className="my-3 h-px bg-white/[.07]" />
          <Row label="멤버십">
            <Seg value={f.tier} onChange={t => setF(x => ({ ...x, tier: t }))} items={[['', '없음'], ['GOLD', 'GOLD'], ['BLACK', 'BLACK'], ['SIGNATURE', 'SIGNATURE']]} />
          </Row>
          {f.tier && <Row label="끝나는 날">
            <input type="date" value={f.until} onChange={e => setF(x => ({ ...x, until: e.target.value }))} className={inputCls} />
            <div className="mt-2 flex flex-wrap gap-1">
              {[1, 3, 6, 12].map(m => <Btn key={m} small onClick={() => addMonths(m)}>+{m}개월</Btn>)}
              <Btn small tone="ghost" onClick={() => setF(x => ({ ...x, until: '' }))}>무기한</Btn>
            </div>
            <p className="mt-1.5 text-[12px] text-[var(--ol-mute)]">유료 등급이고 기간이 남아 있으면 VIP 게시판이 열려요</p>
          </Row>}
          <Row label="구분">
            <Seg value={f.role} onChange={r => setF(x => ({ ...x, role: r }))} items={[['USER', '회원'], ['BUSINESS', '부장'], ['ADMIN', '관리자']]} />
          </Row>
          <Row label="이용">
            <Seg value={f.active ? 'on' : 'off'} onChange={v => setF(x => ({ ...x, active: v === 'on' }))} items={[['on', '이용 중'], ['off', '정지']]} />
            {edit.id === me?.id && <p className="mt-1.5 text-[12px] text-[var(--ol-mute)]">내 계정은 관리자 해제·정지가 안 돼요</p>}
          </Row>
        </>}
      </Modal>
    </AdminShell>
  );
}

// ── 제휴업장 ─────────────────────────────────────────────────────────────────
interface Shop {
  id: string; name: string; region: string; district: string; area: string; address: string; phone: string; mainType: string; categories: string[];
  images: string[]; status: string; rejectReason: string | null; isPremium: boolean; viewCount: number; reviewCount: number; ratingSum: number;
  createdAt: string; owner: { email: string }; _count: { reservations: number };
}
const MAIN_TYPES = ['룸', '퍼블릭', '하이퍼', '쩜오', '텐카페', '텐프로', '일프로', '바', '라운지', '마사지', '스파', '노래방'];
const ROOM_KIND_TAGS = ['퍼블릭', '하퍼', '쩜오', '텐카', '텐프로', '일프로'];
const SHOP_ST: Record<string, [string, string]> = { PENDING: ['승인 대기', 'gold'], APPROVED: ['노출 중', 'green'], REJECTED: ['반려', 'red'], HIDDEN: ['숨김', 'gray'] };
export function AdminPartners() {
  const [status, setStatus] = useState(useQ('status'));
  const [q, setQ] = useState('');
  const { rows, load } = useAdminList<Shop>(`/admin/shops${qs({ status, q })}`);
  const [edit, setEdit] = useState<Shop | null>(null);
  const [f, setF] = useState({ mainType: '', tags: [] as string[], premium: false, status: '', reason: '' });
  const open = (s: Shop) => { setEdit(s); setF({ mainType: s.mainType, tags: s.categories, premium: s.isPremium, status: s.status, reason: s.rejectReason ?? '' }); };
  const toggleTag = (t: string) => setF(x => ({ ...x, tags: x.tags.includes(t) ? x.tags.filter(y => y !== t) : [...x.tags, t] }));
  async function save() {
    if (!edit) return;
    const categories = [f.mainType, ...f.tags.filter(t => t !== f.mainType)];
    const body: Record<string, unknown> = { mainType: f.mainType, categories, isPremium: f.premium };
    if (f.status !== edit.status) { body.status = f.status; body.reason = f.reason; }
    if (await act(api.patch(`/admin/shops/${edit.id}`, body), '저장했어요')) { setEdit(null); load(); }
  }
  const quick = async (s: Shop, body: Record<string, unknown>, ok: string) => { if (await act(api.patch(`/admin/shops/${s.id}`, body), ok)) load(); };
  return (
    <AdminShell title="제휴업장" sub="승인·숨김, 추천업장(맨 위 노출), 업종·룸 종류 태그">
      <Filters>
        <SearchBox value={q} onChange={setQ} placeholder="업장 이름" />
        <Seg value={status} onChange={setStatus} items={[['', '전체'], ['PENDING', '승인 대기'], ['APPROVED', '노출 중'], ['HIDDEN', '숨김'], ['REJECTED', '반려']]} />
      </Filters>
      <Table head={['업장', '업종 · 태그', '지역', '상태', '추천', '예약 · 조회', '']} loading={!rows} empty={rows?.length === 0}>
        {rows?.map(s => (
          <tr key={s.id}>
            <td className="min-w-[220px]">
              <div className="flex items-center gap-3">
                <img src={s.images[0] || '/ol/venue-1.jpg'} alt="" className="w-11 h-11 rounded-[3px] object-cover bg-white/5 flex-shrink-0" />
                <div className="min-w-0">
                  <Link to={`/partners/${s.id}`} target="_blank" className="font-medium hover:text-[var(--ol-gold3)]">{s.name}</Link>
                  <p className="text-[12px] text-[var(--ol-mute)] truncate">{tel(s.phone)} · {s.owner.email.endsWith('@kakao.manwol') ? '카카오 회원' : s.owner.email}</p>
                </div>
              </div>
            </td>
            <td className="min-w-[160px]"><div className="flex flex-wrap gap-1"><Badge tone="gold">{s.mainType}</Badge>{s.categories.filter(c => c !== s.mainType).map(c => <Badge key={c}>{c}</Badge>)}</div></td>
            <td className="whitespace-nowrap text-[var(--ol-sub)]">{zoneOf(s)} · {s.district}</td>
            <td><Badge tone={SHOP_ST[s.status]?.[1]}>{SHOP_ST[s.status]?.[0] ?? s.status}</Badge></td>
            <td><button onClick={() => quick(s, { isPremium: !s.isPremium }, s.isPremium ? '추천을 뺐어요' : '추천업장으로 올렸어요')} className={`text-[13px] ${s.isPremium ? 'text-[var(--ol-gold3)]' : 'text-[var(--ol-mute)]'}`}>{s.isPremium ? '★ 추천' : '☆'}</button></td>
            <td className="whitespace-nowrap text-[var(--ol-sub)]">{s._count.reservations} · {won(s.viewCount)}</td>
            <td className="whitespace-nowrap space-x-1">
              {s.status === 'PENDING' && <Btn small tone="gold" onClick={() => quick(s, { status: 'APPROVED' }, '승인했어요')}>승인</Btn>}
              <Btn small onClick={() => open(s)}>고치기</Btn>
            </td>
          </tr>
        ))}
      </Table>
      <Modal open={!!edit} title={edit?.name ?? ''} onClose={() => setEdit(null)}
        foot={<><Btn tone="ghost" onClick={() => setEdit(null)}>닫기</Btn><Btn tone="gold" onClick={save}>저장</Btn></>}>
        {edit && <>
          <Row label="주소"><span className="text-[var(--ol-sub)]">{edit.address}</span></Row>
          <Row label="대표 업종">
            <select value={f.mainType} onChange={e => setF(x => ({ ...x, mainType: e.target.value }))} className={inputCls}>
              {[...new Set([f.mainType, ...MAIN_TYPES])].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Row>
          <Row label="룸 종류">
            <div className="flex flex-wrap gap-1">{ROOM_KIND_TAGS.map(t => <button key={t} onClick={() => toggleTag(t)} aria-pressed={f.tags.includes(t)} className="ol-chip h-[32px] px-3 text-[13px]">{t}</button>)}</div>
            <p className="mt-1.5 text-[12px] text-[var(--ol-mute)]">앱 [룸] 아래 퍼블릭·하퍼·쩜오… 칩에서 이 태그로 걸러져요</p>
          </Row>
          <Row label="추천업장">
            <Seg value={f.premium ? 'y' : 'n'} onChange={v => setF(x => ({ ...x, premium: v === 'y' }))} items={[['y', '추천(맨 위)'], ['n', '일반']]} />
          </Row>
          <Row label="상태">
            <Seg value={f.status} onChange={v => setF(x => ({ ...x, status: v }))} items={[['APPROVED', '노출'], ['HIDDEN', '숨김'], ['REJECTED', '반려'], ['PENDING', '대기']]} />
            {f.status === 'REJECTED' && f.status !== edit.status && <input value={f.reason} onChange={e => setF(x => ({ ...x, reason: e.target.value }))} placeholder="반려 사유(사장님께 알림으로 가요)" className={`${inputCls} mt-2`} />}
          </Row>
        </>}
      </Modal>
    </AdminShell>
  );
}

// ── 부장 ─────────────────────────────────────────────────────────────────────
interface Mgr {
  id: string; name: string; photoUrl: string | null; phone: string; kakaoId: string | null; areas: string[]; headline: string; status: string;
  adUntil: string | null; recommendUntil: string | null; isActive: boolean; viewCount: number; inquiryCount: number; createdAt: string;
  user: { email: string; nickname: string | null; role: string }; _count: { purchases: number };
}
export function AdminManagers() {
  const [q, setQ] = useState('');
  const { rows, load } = useAdminList<Mgr>(`/admin/ol/managers${qs({ q })}`);
  const [edit, setEdit] = useState<Mgr | null>(null);
  const [f, setF] = useState({ ad: '', rec: '', active: true });
  const open = (m: Mgr) => { setEdit(m); setF({ ad: dayInput(m.adUntil), rec: dayInput(m.recommendUntil), active: m.isActive }); };
  const plus = (k: 'ad' | 'rec', n: number) => setF(x => {
    const base = x[k] && new Date(x[k]) > new Date() ? new Date(x[k]) : new Date();
    base.setDate(base.getDate() + n);
    return { ...x, [k]: base.toISOString().slice(0, 10) };
  });
  async function save() {
    if (!edit) return;
    if (await act(api.patch(`/admin/ol/managers/${edit.id}`, { isActive: f.active, adUntil: fromDayInput(f.ad), recommendUntil: fromDayInput(f.rec) }), '저장했어요')) { setEdit(null); load(); }
  }
  const live = (m: Mgr) => m.isActive && !!m.adUntil && new Date(m.adUntil) > new Date();
  return (
    <AdminShell title="부장" sub="목록 노출 기간·추천 부장 기간을 직접 넣거나 빼요">
      <Filters><SearchBox value={q} onChange={setQ} placeholder="이름·전화" /></Filters>
      <Table head={['부장', '지역', '노출', '노출 끝', '추천 끝', '조회 · 문의', '광고 구매', '']} loading={!rows} empty={rows?.length === 0}>
        {rows?.map(m => (
          <tr key={m.id}>
            <td className="min-w-[200px]">
              <div className="flex items-center gap-3">
                <img src={m.photoUrl || '/ol/manager-1.jpg'} alt="" className="w-10 h-10 rounded-full object-cover bg-white/5 flex-shrink-0" />
                <div className="min-w-0"><p className="font-medium">{m.name}</p><p className="text-[12px] text-[var(--ol-mute)] truncate max-w-[220px]">{tel(m.phone)}{m.headline && ` · ${m.headline}`}</p></div>
              </div>
            </td>
            <td className="text-[var(--ol-sub)]">{m.areas.join(', ') || '-'}</td>
            <td>{live(m) ? <Badge tone="green">노출 중</Badge> : !m.isActive ? <Badge tone="red">숨김</Badge> : <Badge>기간 끝</Badge>}</td>
            <td className="whitespace-nowrap">{dt(m.adUntil)}</td>
            <td className="whitespace-nowrap">{m.recommendUntil && new Date(m.recommendUntil) > new Date() ? <span className="text-[var(--ol-gold3)]">{dt(m.recommendUntil)}</span> : '-'}</td>
            <td className="whitespace-nowrap text-[var(--ol-sub)]">{won(m.viewCount)} · {m.inquiryCount}</td>
            <td className="text-[var(--ol-sub)]">{m._count.purchases}건</td>
            <td><Btn small onClick={() => open(m)}>고치기</Btn></td>
          </tr>
        ))}
      </Table>
      <Modal open={!!edit} title={edit?.name ?? ''} onClose={() => setEdit(null)}
        foot={<><Btn tone="ghost" onClick={() => setEdit(null)}>닫기</Btn><Btn tone="gold" onClick={save}>저장</Btn></>}>
        {edit && <>
          <Row label="계정">{edit.user.nickname || edit.user.email}</Row>
          <Row label="노출 끝">
            <input type="date" value={f.ad} onChange={e => setF(x => ({ ...x, ad: e.target.value }))} className={inputCls} />
            <div className="mt-2 flex gap-1">{[7, 30, 90].map(n => <Btn key={n} small onClick={() => plus('ad', n)}>+{n}일</Btn>)}<Btn small tone="ghost" onClick={() => setF(x => ({ ...x, ad: '' }))}>비우기</Btn></div>
          </Row>
          <Row label="추천 끝">
            <input type="date" value={f.rec} onChange={e => setF(x => ({ ...x, rec: e.target.value }))} className={inputCls} />
            <div className="mt-2 flex gap-1">{[7, 30].map(n => <Btn key={n} small onClick={() => plus('rec', n)}>+{n}일</Btn>)}<Btn small tone="ghost" onClick={() => setF(x => ({ ...x, rec: '' }))}>비우기</Btn></div>
          </Row>
          <Row label="보이기">
            <Seg value={f.active ? 'on' : 'off'} onChange={v => setF(x => ({ ...x, active: v === 'on' }))} items={[['on', '보임'], ['off', '숨김']]} />
          </Row>
        </>}
      </Modal>
    </AdminShell>
  );
}

// ── 커뮤니티 ─────────────────────────────────────────────────────────────────
interface Post {
  id: string; board: string; tag: string | null; title: string; content: string; isNotice: boolean; isBlurred: boolean; isActive: boolean;
  likeCount: number; commentCount: number; viewCount: number; createdAt: string; mediaUrls: string[];
  author: { id: string; nickname: string | null; email: string; role: string; membershipTier: string | null };
  reports: { reason: string; createdAt: string }[]; _count: { reports: number };
}
export function AdminCommunity() {
  const [board, setBoard] = useState('');
  const [view, setView] = useState(useQ('reported') ? 'reported' : '');
  const [q, setQ] = useState('');
  const { rows, load } = useAdminList<Post>(`/admin/ol/posts${qs({ board, q, reported: view === 'reported' ? '1' : '', hidden: view === 'hidden' ? '1' : '' })}`);
  const set = async (p: Post, body: Record<string, unknown>, ok: string) => { if (await act(api.patch(`/admin/ol/posts/${p.id}`, body), ok)) load(); };
  return (
    <AdminShell title="커뮤니티" sub="글 숨기기·공지 고정·신고 처리" right={<Link to="/community/write" target="_blank"><Btn>공지 쓰기</Btn></Link>}>
      <Filters>
        <SearchBox value={q} onChange={setQ} placeholder="제목·내용" />
        <Seg value={board} onChange={setBoard} items={[['', '전체 게시판'], ['VIP', 'VIP'], ['FREE', '자유']]} />
        <Seg value={view} onChange={setView} items={[['', '모든 글'], ['reported', '신고된 글'], ['hidden', '숨긴 글']]} />
      </Filters>
      <div className="space-y-2">
        {!rows && <Card className="py-14 text-center text-[13px] text-[var(--ol-mute)]">불러오는 중…</Card>}
        {rows?.length === 0 && <Card className="py-14 text-center text-[13px] text-[var(--ol-mute)]">없어요</Card>}
        {rows?.map(p => (
          <Card key={p.id} className={`p-4 lg:p-5 ${p.isActive ? '' : 'opacity-55'}`}>
            <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
              <Badge tone={p.board === 'VIP' ? 'gold' : 'gray'}>{p.board === 'VIP' ? 'VIP' : '자유'}</Badge>
              {p.tag && <Badge>{p.tag}</Badge>}
              {p.isNotice && <Badge tone="blue">공지</Badge>}
              {!p.isActive && <Badge tone="red">숨김</Badge>}
              {p._count.reports > 0 && <Badge tone="red">신고 {p._count.reports}</Badge>}
              <span className="ml-1 text-[var(--ol-mute)]">{userName(p.author)}{p.author.membershipTier && ` · ${p.author.membershipTier}`} · {dt(p.createdAt, true)} · 조회 {p.viewCount} · 댓글 {p.commentCount} · 좋아요 {p.likeCount}</span>
            </div>
            <div className="mt-2 flex gap-4">
              <div className="flex-1 min-w-0">
                <Link to={`/community/${p.id}`} target="_blank" className="text-[15px] font-semibold hover:text-[var(--ol-gold3)]">{p.title || '(제목 없음)'}</Link>
                <p className="mt-1 text-[13.5px] text-[var(--ol-sub)] line-clamp-2 whitespace-pre-line">{p.content}</p>
                {p.reports.length > 0 && <p className="mt-2 text-[12.5px] text-[#ff9b8c]">신고 사유 · {p.reports.map(r => r.reason).join(' / ')}</p>}
              </div>
              {p.mediaUrls[0] && <img src={p.mediaUrls[0]} alt="" className="w-16 h-16 rounded-[3px] object-cover flex-shrink-0" />}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.isActive ? <Btn small tone="red" onClick={() => set(p, { isActive: false }, '숨겼어요')}>숨기기</Btn> : <Btn small onClick={() => set(p, { isActive: true }, '다시 보이게 했어요')}>다시 보이기</Btn>}
              <Btn small onClick={() => set(p, { isNotice: !p.isNotice }, p.isNotice ? '공지를 풀었어요' : '공지로 고정했어요')}>{p.isNotice ? '공지 풀기' : '공지 고정'}</Btn>
              <Btn small onClick={() => set(p, { board: p.board === 'VIP' ? 'FREE' : 'VIP' }, '게시판을 옮겼어요')}>{p.board === 'VIP' ? '자유로 옮기기' : 'VIP로 옮기기'}</Btn>
              {p._count.reports > 0 && <Btn small tone="ghost" onClick={() => set(p, { clearReports: true }, '신고를 정리했어요')}>신고 문제없음</Btn>}
            </div>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}

// ── 예약 ─────────────────────────────────────────────────────────────────────
interface Resv {
  id: string; code: string; date: string; time: string; status: string; totalPrice: number; finalPrice: number; request: string; createdAt: string; phone: string | null;
  shop: { id: string; name: string; district: string }; user: { nickname: string | null; email: string; membershipTier: string | null } | null;
}
const RESV_ST: Record<string, [string, string]> = {
  REQUESTED: ['확정 대기', 'gold'], CONFIRMED: ['확정', 'green'], REJECTED: ['거절', 'red'], CANCELLED: ['취소', 'gray'], COMPLETED: ['이용 완료', 'blue'], NOSHOW: ['노쇼', 'red'],
};
export function AdminReservations() {
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const { rows } = useAdminList<Resv>(`/admin/ol/reservations${qs({ status, date })}`);
  return (
    <AdminShell title="예약" sub="모든 제휴업장 예약 (확정·거절은 업장 사장님이 해요)">
      <Filters>
        <input type="date" value={date} onChange={e => setDate(e.target.value)} className={`${inputCls} !w-[170px] !h-[34px]`} />
        {date && <Btn small tone="ghost" onClick={() => setDate('')}>날짜 지우기</Btn>}
        <Seg value={status} onChange={setStatus} items={[['', '전체'], ...Object.entries(RESV_ST).map(([k, v]) => [k, v[0]] as [string, string])]} />
      </Filters>
      <Table head={['이용일', '업장', '예약자', '금액', '요청', '상태', '번호', '신청']} loading={!rows} empty={rows?.length === 0}>
        {rows?.map(r => (
          <tr key={r.id}>
            <td className="whitespace-nowrap font-medium">{r.date.slice(5).replace('-', '/')} {r.time}</td>
            <td className="whitespace-nowrap"><Link to={`/partners/${r.shop.id}`} target="_blank" className="hover:text-[var(--ol-gold3)]">{r.shop.name}</Link><span className="ml-1 text-[12px] text-[var(--ol-mute)]">{r.shop.district}</span></td>
            <td className="whitespace-nowrap">{r.user ? userName(r.user) : tel(r.phone)}{r.user?.membershipTier && <span className="ml-1"><Badge tone={TIER_TONE[r.user.membershipTier]}>{r.user.membershipTier}</Badge></span>}</td>
            <td className="whitespace-nowrap tabular-nums">{won(r.finalPrice)}원</td>
            <td className="max-w-[220px] text-[var(--ol-sub)] truncate">{r.request || '-'}</td>
            <td><Badge tone={RESV_ST[r.status]?.[1]}>{RESV_ST[r.status]?.[0] ?? r.status}</Badge></td>
            <td className="text-[var(--ol-mute)] tabular-nums">{r.code}</td>
            <td className="whitespace-nowrap text-[var(--ol-mute)]">{dt(r.createdAt, true)}</td>
          </tr>
        ))}
      </Table>
    </AdminShell>
  );
}

// ── 광고 매출 ────────────────────────────────────────────────────────────────
interface Ad { id: string; item: string; label: string; cost: number; startsAt: string; endsAt: string; createdAt: string; user: { nickname: string | null; email: string }; manager: { name: string } | null }
export function AdminAds() {
  const { rows } = useAdminList<Ad>('/admin/ol/ads');
  const month = new Date().toISOString().slice(0, 7);
  const sumMonth = rows?.filter(a => a.createdAt.startsWith(month)).reduce((n, a) => n + a.cost, 0) ?? 0;
  const sumAll = rows?.reduce((n, a) => n + a.cost, 0) ?? 0;
  return (
    <AdminShell title="광고 매출" sub="부장 노출·추천 광고 구매 내역 (알)">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Stat label="이번 달" value={won(sumMonth)} sub={`${rows?.filter(a => a.createdAt.startsWith(month)).length ?? 0}건`} />
        <Stat label="최근 200건 합계" value={won(sumAll)} sub={`${rows?.length ?? 0}건`} />
      </div>
      <Table head={['구매일', '부장', '상품', '알', '기간']} loading={!rows} empty={rows?.length === 0}>
        {rows?.map(a => (
          <tr key={a.id}>
            <td className="whitespace-nowrap text-[var(--ol-sub)]">{dt(a.createdAt, true)}</td>
            <td className="whitespace-nowrap">{a.manager?.name ?? userName(a.user)}</td>
            <td>{a.label}</td>
            <td className="tabular-nums">{won(a.cost)}</td>
            <td className="whitespace-nowrap text-[var(--ol-sub)]">{dt(a.startsAt)} ~ {dt(a.endsAt)}</td>
          </tr>
        ))}
      </Table>
    </AdminShell>
  );
}
