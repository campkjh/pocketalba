// 원라인 한 지갑(261216 사장 "밤의천하 · 원라인 포인트 연동" → '한 지갑으로').
// 원라인 계정으로 들어온 회원(User.olEmployeeId)의 포인트 = 원라인 포인트(진짜 잔액은 원라인 원장 하나).
// 원라인 쪽 짝 = onelinesolution src/lib/nightking/link.ts(형식이 같아야 한다).
//  ① 들어가기: 원라인이 https://nightking.kr/?ol=<표> 로 연다 → POST /api/auth/oneline {token} → verifyOlSso
//     표 = base64url(JSON{v,eid,cid,nick,store,exp,n}).base64url(HMAC-SHA256(비밀, 앞부분)) · 3분 · n 한 번만(OlSsoNonce)
//  ② 포인트: 원라인 POST /api/nightking/points · 머리 x-nk-ts(ms) · x-nk-sig = hex HMAC(비밀, `${ts}.${본문}`)
//     balance · spend · credit · refund(request_id 같으면 한 번만)
// 비밀 = env NIGHTKING_LINK_SECRET(원라인과 같은 값). 없으면 연동 꺼짐.
//  ③ 마스터 전환(261217): 원라인 마스터가 계정 전환으로 들어온 세션이면 표에 vm:1 → 그 계정으로 로그인은 하되
//     JWT 에 olvm → 그 요청들에선 포인트 쓰기 막음(olViewScope · OlViewOnlyError). 원라인 '전환해도 돈은 그대로' 원칙.
import { AsyncLocalStorage } from 'node:async_hooks';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

const ORIGIN = (process.env.ONELINE_ORIGIN || 'https://onelinesolution.kr').trim();
export const olSecret = () => (process.env.NIGHTKING_LINK_SECRET || '').trim();
const mac = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest();

export class OlUnavailableError extends Error {
  constructor(msg = '원라인 포인트에 잠시 연결할 수 없어요') { super(msg); }
}
export class OlNotEnoughError extends Error {
  points: number;
  constructor(points: number) { super('포인트가 부족해요'); this.points = points; }
}
export class OlViewOnlyError extends Error {
  constructor() { super('마스터 전환 중엔 포인트를 쓸 수 없어요'); }
}

// ③ 요청 단위 '보기만' 표지 — index.ts 가 Authorization JWT 의 olvm 을 보고 감싼다
const viewOnly = new AsyncLocalStorage<boolean>();
export function olViewScope(on: boolean, next: () => void) { if (on) viewOnly.run(true, next); else next(); }
export const olViewOnly = () => viewOnly.getStore() === true;

/** ① 표 확인 — 맞으면 내용 */
export function verifyOlSso(token: string, nowMs = Date.now()): { eid: string; cid: string; nick: string; store: string; n: string; vm: boolean } | null {
  const secret = olSecret();
  const [body, sig] = String(token || '').split('.');
  if (!secret || !body || !sig) return null;
  const want = mac(secret, body);
  const got = Buffer.from(sig, 'base64url');
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const o = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (o.v !== 1 || typeof o.exp !== 'number' || o.exp * 1000 < nowMs) return null;
    if (typeof o.eid !== 'string' || !/^[0-9a-f-]{36}$/i.test(o.eid) || typeof o.n !== 'string') return null;
    return { eid: o.eid, cid: String(o.cid || ''), nick: String(o.nick || ''), store: String(o.store || ''), n: o.n, vm: o.vm === 1 };
  } catch { return null; }
}

type OlRes = { ok: boolean; points?: number; code?: string; error?: string; deduped?: boolean };

async function call(body: Record<string, unknown>): Promise<OlRes> {
  const secret = olSecret();
  if (!secret) throw new OlUnavailableError('원라인 연동이 꺼져 있어요');
  const raw = JSON.stringify(body);
  const ts = String(Date.now());
  let r: Response;
  try {
    r = await fetch(`${ORIGIN}/api/nightking/points`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'nightking-server', 'x-nk-ts': ts, 'x-nk-sig': mac(secret, `${ts}.${raw}`).toString('hex') },
      body: raw,
      signal: AbortSignal.timeout(8000),
    });
  } catch { throw new OlUnavailableError(); }
  const j = (await r.json().catch(() => ({}))) as OlRes;
  if (r.status >= 500 || r.status === 401) throw new OlUnavailableError();
  return j;
}

export async function olBalance(eid: string): Promise<number> {
  const j = await call({ action: 'balance', employee_id: eid });
  if (!j.ok) throw new OlUnavailableError(j.error);
  return Number(j.points) || 0;
}

// 한 트랜잭션(runTx) 안에서 원라인에서 뺀 것 — 트랜잭션이 깨지면 되돌린다
// (넣은 것은 같은 만큼 다시 빼서 되돌림 — 그새 써 버렸으면 기록만 남김)
type Moved = { eid: string; rid: string; kind: 'spend' | 'credit'; amount: number };
const pending = new AsyncLocalStorage<Moved[]>();
export const olTxScope = <T>(fn: () => Promise<T>) => pending.run([], async () => {
  try { return await fn(); }
  catch (e) {
    for (const p of (pending.getStore() || []).reverse()) {
      const undo = p.kind === 'spend' ? olRefund(p.eid, p.rid) : olSpendRaw(p.eid, p.amount, '취소').then(() => undefined);
      await undo.catch(err => console.error('[oneline] 되돌리기 실패', p.kind, p.rid, err?.message));
    }
    throw e;
  }
});

/** 빼기 — 모자라면 OlNotEnoughError · 남은 포인트 */
async function olSpendRaw(eid: string, amount: number, note: string): Promise<{ points: number; rid: string }> {
  const rid = randomUUID();
  const j = await call({ action: 'spend', employee_id: eid, amount, request_id: rid, note });
  if (!j.ok) {
    if (j.code === 'NOT_ENOUGH') throw new OlNotEnoughError(Number(j.points) || 0);
    throw new OlUnavailableError(j.error);
  }
  return { points: Number(j.points) || 0, rid };
}

export async function olSpend(eid: string, amount: number, note: string): Promise<{ points: number; rid: string }> {
  if (olViewOnly()) throw new OlViewOnlyError();
  const r = await olSpendRaw(eid, amount, note);
  pending.getStore()?.push({ eid, rid: r.rid, kind: 'spend', amount });
  return r;
}

/** 넣기(환불·보상·관리자) */
export async function olCredit(eid: string, amount: number, note: string): Promise<{ points: number; rid: string }> {
  const rid = randomUUID();
  const j = await call({ action: 'credit', employee_id: eid, amount, request_id: rid, note });
  if (!j.ok) throw new OlUnavailableError(j.error);
  pending.getStore()?.push({ eid, rid, kind: 'credit', amount });
  return { points: Number(j.points) || 0, rid };
}

export async function olRefund(eid: string, rid: string): Promise<void> {
  // 같은 rid 는 원라인이 한 번만 — 두어 번 다시 해도 안전
  for (let i = 0; i < 3; i++) {
    try { await call({ action: 'refund', employee_id: eid, request_id: rid }); return; }
    catch (e) { if (i === 2) throw e; await new Promise(r => setTimeout(r, 400 * (i + 1))); }
  }
}
