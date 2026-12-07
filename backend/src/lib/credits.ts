// 크레딧 잔액 변경은 전부 여기를 거침.
// "읽고 → 계산해서 → 덮어쓰기"를 하면 동시 요청에 잔액이 틀어지므로
// DB 에서 조건부 증감(decrement/increment)으로 한 번에 바꾼다.
import { Prisma } from '@prisma/client';
import prisma from './prisma';

export type Tx = Prisma.TransactionClient;

export class InsufficientCreditsError extends Error {
  constructor() {
    super('크레딧이 부족합니다');
  }
}

interface LogFields {
  type: string;
  note?: string;
  jobPostId?: string;
  bannerId?: string;
}

/** 잔액이 cost 이상일 때만 차감. 모자라면 InsufficientCreditsError. 차감 후 잔액을 돌려줌 */
export async function spendCredits(tx: Tx, userId: string, cost: number, log: LogFields): Promise<number> {
  if (!Number.isInteger(cost) || cost < 0) throw new Error('잘못된 금액');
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
  await tx.creditBalance.upsert({ where: { userId }, update: {}, create: { userId, amount: 0 } });
  // 현재 잔액만큼까지만 깎음 (행 잠금 후 계산)
  const [row] = await tx.$queryRaw<{ amount: number }[]>`SELECT amount FROM "CreditBalance" WHERE "userId" = ${userId} FOR UPDATE`;
  const take = Math.min(row?.amount ?? 0, -delta);
  const after = (row?.amount ?? 0) - take;
  await tx.creditBalance.update({ where: { userId }, data: { amount: after } });
  await tx.creditLog.create({ data: { userId, type: 'ADMIN_ADJUST', amount: -take, balanceAfter: after, note } });
  return after;
}

export function runTx<T>(fn: (tx: Tx) => Promise<T>) {
  return prisma.$transaction(fn, { timeout: 15000 });
}
