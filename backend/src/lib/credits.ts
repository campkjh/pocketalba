// 크레딧 잔액 변경은 전부 여기를 거침.
// "읽고 → 계산해서 → 덮어쓰기"를 하면 동시 요청에 잔액이 틀어지므로
// DB 에서 조건부 증감(decrement/increment)으로 한 번에 바꾼다.
import { Prisma } from '@prisma/client';
import prisma from './prisma';
import { OlNotEnoughError, OlViewOnlyError, olBalance, olCredit, olSpend, olTxScope } from './oneline';

export type Tx = Prisma.TransactionClient;

export class InsufficientCreditsError extends Error {
  /** 원라인 마스터 전환 중(보기만) — 모자란 게 아니라 쓰기가 막힌 것 */
  viewOnly: boolean;
  constructor(viewOnly = false) {
    super(viewOnly ? '마스터 전환 중엔 포인트를 쓸 수 없어요' : '크레딧이 부족합니다');
    this.viewOnly = viewOnly;
  }
}

interface LogFields {
  type: string;
  note?: string;
  jobPostId?: string;
  bannerId?: string;
}

// 원라인 계정 회원(olEmployeeId) = 원라인 포인트가 진짜 잔액(lib/oneline · 261216 한 지갑) — 여기 CreditBalance 는 안 쓴다(줄 기록만)
async function olOf(tx: Tx, userId: string): Promise<string | null> {
  const u = await tx.user.findUnique({ where: { id: userId }, select: { olEmployeeId: true } });
  return u?.olEmployeeId ?? null;
}

/** 지금 잔액(화면용) — 원라인 계정이면 원라인 포인트 */
export async function balanceOf(userId: string): Promise<{ amount: number; oneline: boolean }> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { olEmployeeId: true, creditBalance: { select: { amount: true } } } });
  if (u?.olEmployeeId) return { amount: await olBalance(u.olEmployeeId), oneline: true };
  return { amount: u?.creditBalance?.amount ?? 0, oneline: false };
}

/** 잔액이 cost 이상일 때만 차감. 모자라면 InsufficientCreditsError. 차감 후 잔액을 돌려줌 */
export async function spendCredits(tx: Tx, userId: string, cost: number, log: LogFields): Promise<number> {
  if (!Number.isInteger(cost) || cost < 0) throw new Error('잘못된 금액');
  const eid = await olOf(tx, userId);
  if (eid) {
    if (cost === 0) return olBalance(eid);
    try {
      const r = await olSpend(eid, cost, log.note || log.type);
      await tx.creditLog.create({ data: { userId, type: log.type, amount: -cost, balanceAfter: r.points, note: log.note, jobPostId: log.jobPostId, bannerId: log.bannerId, olRequestId: r.rid } });
      return r.points;
    } catch (e) {
      if (e instanceof OlNotEnoughError) throw new InsufficientCreditsError();
      if (e instanceof OlViewOnlyError) throw new InsufficientCreditsError(true);
      throw e;
    }
  }
  const r = await tx.creditBalance.updateMany({
    where: { userId, amount: { gte: cost } },
    data: { amount: { decrement: cost } },
  });
  if (r.count === 0) throw new InsufficientCreditsError();
  const bal = await tx.creditBalance.findUniqueOrThrow({ where: { userId } });
  await tx.creditLog.create({
    data: { userId, type: log.type, amount: -cost, balanceAfter: bal.amount, note: log.note, jobPostId: log.jobPostId, bannerId: log.bannerId },
  });
  return bal.amount;
}

/** 적립(충전·환불·보상). amount 는 양수 */
export async function addCredits(tx: Tx, userId: string, amount: number, log: LogFields): Promise<number> {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('잘못된 금액');
  const eid = await olOf(tx, userId);
  if (eid) {
    if (amount === 0) return olBalance(eid);
    const r = await olCredit(eid, amount, log.note || log.type);
    await tx.creditLog.create({ data: { userId, type: log.type, amount, balanceAfter: r.points, note: log.note, jobPostId: log.jobPostId, bannerId: log.bannerId, olRequestId: r.rid } });
    return r.points;
  }
  const bal = await tx.creditBalance.upsert({
    where: { userId },
    update: { amount: { increment: amount } },
    create: { userId, amount },
  });
  await tx.creditLog.create({
    data: { userId, type: log.type, amount, balanceAfter: bal.amount, note: log.note, jobPostId: log.jobPostId, bannerId: log.bannerId },
  });
  return bal.amount;
}

/** 관리자 조정: 음수면 0 밑으로는 안 내려가게 */
export async function adjustCredits(tx: Tx, userId: string, delta: number, note: string): Promise<number> {
  if (!Number.isInteger(delta)) throw new Error('잘못된 금액');
  if (delta >= 0) return addCredits(tx, userId, delta, { type: 'ADMIN_ADJUST', note });
  const eid = await olOf(tx, userId);
  if (eid) {
    // 원라인 계정 — 있는 만큼까지만 뺀다
    const take = Math.min(await olBalance(eid), -delta);
    return take > 0 ? spendCredits(tx, userId, take, { type: 'ADMIN_ADJUST', note }) : olBalance(eid);
  }
  await tx.creditBalance.upsert({ where: { userId }, update: {}, create: { userId, amount: 0 } });
  // 현재 잔액만큼까지만 깎음 (행 잠금 후 계산)
  const [row] = await tx.$queryRaw<{ amount: number }[]>`SELECT amount FROM "CreditBalance" WHERE "userId" = ${userId} FOR UPDATE`;
  const take = Math.min(row?.amount ?? 0, -delta);
  const after = (row?.amount ?? 0) - take;
  await tx.creditBalance.update({ where: { userId }, data: { amount: after } });
  await tx.creditLog.create({ data: { userId, type: 'ADMIN_ADJUST', amount: -take, balanceAfter: after, note } });
  return after;
}

// 원라인 계정 포인트를 움직였는데 트랜잭션이 깨지면 원라인 쪽도 되돌린다(olTxScope)
export function runTx<T>(fn: (tx: Tx) => Promise<T>) {
  return olTxScope(() => prisma.$transaction(fn, { timeout: 15000 }));
}
