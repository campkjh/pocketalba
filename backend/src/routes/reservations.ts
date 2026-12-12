// 예약: 손님 신청·조회·취소, 사장님 확정·거절·완료, 방문 후기
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { optionalUserId } from '../lib/validate';
import { createNotification } from '../lib/notifications';
import { runTx } from '../lib/credits';
import {
  bookableDates, cleanList, kstDate, normalizePhone, parseList, randomCode, REVIEW_KEYWORDS, slotsFor, validHHMM,
} from '../lib/shopUtil';
import { reviewOut } from './shops';

const router = Router();

const STATUS_KO: Record<string, string> = {
  REQUESTED: '확정 대기', CONFIRMED: '예약 확정', REJECTED: '예약 불가', CANCELLED: '취소됨', COMPLETED: '이용 완료', NOSHOW: '노쇼',
};

type Item = { courseId: string; name: string; minutes: number; price: number; salePrice: number; count: number };

function out(r: any) {
  return {
    id: r.id, code: r.code, shopId: r.shopId, date: r.date, time: r.time, startsAt: r.startsAt,
    items: (() => { try { return JSON.parse(r.items); } catch { return []; } })(),
    totalPrice: r.totalPrice, discount: r.discount, finalPrice: r.finalPrice, request: r.request,
    status: r.status, statusLabel: STATUS_KO[r.status] ?? r.status, createdAt: r.createdAt,
    phone: r.phone ? r.phone.replace(/^(\d{3})\d+(\d{4})$/, '$1-****-$2') : null,
    shop: r.shop ? { id: r.shop.id, name: r.shop.name, area: r.shop.area, phone: r.shop.phone, image: parseList(r.shop.images)[0] ?? null, address: r.shop.address } : undefined,
    hasReview: r.review !== undefined ? !!r.review : undefined,
  };
}

// POST /api/reservations — 예약 신청 (비회원도 휴대폰 번호로 가능)
router.post('/', async (req, res) => {
  const userId = optionalUserId(req);
  const { shopId, date, time, request } = req.body ?? {};
  const phone = normalizePhone(req.body?.phone);
  if (!phone) { res.status(400).json({ error: '휴대폰 번호를 확인해 주세요' }); return; }
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !validHHMM(time)) { res.status(400).json({ error: '예약 시간을 다시 골라 주세요' }); return; }

  const shop = await prisma.shop.findUnique({ where: { id: String(shopId) }, include: { courses: { where: { isActive: true } } } });
  if (!shop || shop.status !== 'APPROVED') { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }

  // date 는 영업일. 고른 시각이 그 영업일의 예약 가능 시각인지 서버에서 다시 확인
  if (!bookableDates().includes(date)) { res.status(400).json({ error: '예약할 수 없는 날짜예요' }); return; }
  const slot = slotsFor(shop, date).find(s => s.time === time);
  if (!slot) { res.status(400).json({ error: '이미 지났거나 영업시간이 아닌 시간이에요' }); return; }

  // 코스·인원
  const reqItems = Array.isArray(req.body?.items) ? req.body.items : [];
  const items: Item[] = [];
  for (const it of reqItems.slice(0, 10)) {
    const c = shop.courses.find(x => x.id === it?.courseId);
    const count = parseInt(it?.count, 10);
    if (!c || !Number.isInteger(count) || count < 1 || count > 10) continue;
    items.push({ courseId: c.id, name: `${c.group ? c.group + ' ' : ''}${c.name}`, minutes: c.minutes, price: c.price, salePrice: c.salePrice, count });
  }
  const people = items.reduce((a, i) => a + i.count, 0);
  if (!items.length || people > 10) { res.status(400).json({ error: '코스와 인원을 확인해 주세요 (최대 10명)' }); return; }

  // 장난 예약 막기: 같은 번호로 확정 대기 3건까지
  const pending = await prisma.reservation.count({ where: { phone, status: 'REQUESTED' } });
  if (pending >= 3) { res.status(429).json({ error: '확정 대기 중인 예약이 너무 많아요. 샵 답변 후 다시 신청해 주세요' }); return; }

  const totalPrice = items.reduce((a, i) => a + i.salePrice * i.count, 0);
  const startsAt = kstDate(slot.date, time);

  const reservation = await runTx(async tx => {
    // 쿠폰: 회원이 이 샵 쿠폰을 받아 두었고 안 썼으면 적용 (동시에 두 번 못 쓰게 조건부 갱신)
    let discount = 0;
    let couponId: string | null = null;
    if (userId && req.body?.useCoupon !== false) {
      const c = await tx.shopCoupon.findUnique({ where: { userId_shopId: { userId, shopId: shop.id } } });
      if (c && !c.usedAt) {
        const r = await tx.shopCoupon.updateMany({ where: { id: c.id, usedAt: null }, data: { usedAt: new Date() } });
        if (r.count === 1) {
          discount = Math.floor((totalPrice * c.pct) / 100 / 100) * 100;
          couponId = c.id;
        }
      }
    }
    let code = randomCode();
    for (let i = 0; i < 5 && (await tx.reservation.findUnique({ where: { code } })); i++) code = randomCode();
    const r = await tx.reservation.create({
      data: {
        code, shopId: shop.id, userId, phone, date, time, startsAt,
        items: JSON.stringify(items), totalPrice, discount, finalPrice: totalPrice - discount, couponId,
        request: String(request ?? '').slice(0, 300),
      },
    });
    if (couponId) await tx.shopCoupon.update({ where: { id: couponId }, data: { reservationId: r.id } });
    await tx.shop.update({ where: { id: shop.id }, data: { requestCount: { increment: 1 } } });
    return r;
  });

  const when = `${slot.date.slice(5).replace('-', '/')} ${time}`;
  await createNotification(shop.ownerId, 'RESERVATION_NEW', '새 예약 신청', `${when} · ${items.map(i => `${i.name} ${i.count}명`).join(', ')} — 확정해 주세요.`);
  if (userId) await createNotification(userId, 'RESERVATION_REQUESTED', '예약 신청 완료', `${shop.name} ${when} 예약을 신청했어요. 샵이 확정하면 알려 드릴게요.`);
  res.status(201).json(out({ ...reservation, shop }));
});

// GET /api/reservations/my — 회원 예약 내역
router.get('/my', authenticate, async (req: AuthRequest, res: Response) => {
  const list = await prisma.reservation.findMany({
    where: { userId: req.user!.id },
    include: { shop: true, review: { select: { id: true } } },
    orderBy: { startsAt: 'desc' },
    take: 100,
  });
  res.json(list.map(out));
});

// GET /api/reservations/lookup?phone&code — 비회원 조회
router.get('/lookup', async (req, res) => {
  const phone = normalizePhone(req.query.phone);
  const code = String(req.query.code ?? '').toUpperCase().trim();
  if (!phone || !/^[A-Z0-9]{6}$/.test(code)) { res.status(400).json({ error: '번호와 예약번호를 확인해 주세요' }); return; }
  const r = await prisma.reservation.findFirst({ where: { code, phone }, include: { shop: true } });
  if (!r) { res.status(404).json({ error: '예약을 찾을 수 없어요' }); return; }
  res.json(out(r));
});

async function refundCoupon(tx: any, r: { id: string; couponId: string | null }) {
  if (r.couponId) await tx.shopCoupon.updateMany({ where: { id: r.couponId, reservationId: r.id }, data: { usedAt: null, reservationId: null } });
}

// POST /api/reservations/:id/cancel — 손님 취소 (회원 본인 또는 비회원 번호+예약번호)
router.post('/:id/cancel', async (req, res) => {
  const userId = optionalUserId(req);
  const r = await prisma.reservation.findUnique({ where: { id: req.params.id }, include: { shop: true } });
  if (!r) { res.status(404).json({ error: '예약을 찾을 수 없어요' }); return; }
  const guestOk = !!r.phone && normalizePhone(req.body?.phone) === r.phone && String(req.body?.code ?? '').toUpperCase() === r.code;
  if (!(userId && r.userId === userId) && !guestOk) { res.status(403).json({ error: '본인 예약만 취소할 수 있어요' }); return; }
  if (r.startsAt.getTime() < Date.now()) { res.status(400).json({ error: '예약 시간이 지나 취소할 수 없어요. 샵에 연락해 주세요' }); return; }

  const ok = await runTx(async tx => {
    const u = await tx.reservation.updateMany({ where: { id: r.id, status: { in: ['REQUESTED', 'CONFIRMED'] } }, data: { status: 'CANCELLED' } });
    if (u.count === 0) return false;
    await refundCoupon(tx, r);
    return true;
  });
  if (!ok) { res.status(409).json({ error: '취소할 수 없는 예약이에요' }); return; }
  await createNotification(r.shop.ownerId, 'RESERVATION_CANCELLED', '예약 취소', `${r.date.slice(5)} ${r.time} 예약이 손님에 의해 취소됐어요.`);
  res.json({ ok: true });
});

// ── 사장님 ───────────────────────────────────────────────────────────────────

// GET /api/reservations/owner?status&shopId
router.get('/owner', authenticate, requireRole('BUSINESS', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const where: any = req.user!.role === 'ADMIN' ? {} : { shop: { ownerId: req.user!.id } };
  if (typeof req.query.status === 'string' && req.query.status) where.status = req.query.status;
  if (typeof req.query.shopId === 'string' && req.query.shopId) where.shopId = req.query.shopId;
  const list = await prisma.reservation.findMany({ where, include: { shop: true }, orderBy: [{ startsAt: 'asc' }], take: 300 });
  // 사장님은 연락해야 하니 번호 전체 보임
  res.json(list.map(r => ({ ...out(r), phone: r.phone, isMember: !!r.userId })));
});

const NEXT: Record<string, string[]> = {
  REQUESTED: ['CONFIRMED', 'REJECTED'],
  CONFIRMED: ['COMPLETED', 'NOSHOW', 'CANCELLED'],
};

// PATCH /api/reservations/:id/status {status, memo}
router.patch('/:id/status', authenticate, requireRole('BUSINESS', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const to = String(req.body?.status ?? '');
  const r = await prisma.reservation.findUnique({ where: { id: req.params.id }, include: { shop: true } });
  if (!r || (req.user!.role !== 'ADMIN' && r.shop.ownerId !== req.user!.id)) { res.status(404).json({ error: '예약을 찾을 수 없어요' }); return; }
  if (!(NEXT[r.status] ?? []).includes(to)) { res.status(409).json({ error: `${STATUS_KO[r.status]} 상태에서는 바꿀 수 없어요` }); return; }

  const ok = await runTx(async tx => {
    const u = await tx.reservation.updateMany({
      where: { id: r.id, status: r.status },
      data: { status: to, ownerMemo: req.body?.memo ? String(req.body.memo).slice(0, 200) : undefined, decidedAt: r.status === 'REQUESTED' ? new Date() : undefined },
    });
    if (u.count === 0) return false;
    if (r.status === 'REQUESTED') {
      await tx.shop.update({ where: { id: r.shopId }, data: { decidedCount: { increment: 1 }, ...(to === 'CONFIRMED' ? { confirmCount: { increment: 1 } } : {}) } });
    }
    if (to === 'REJECTED' || to === 'CANCELLED') await refundCoupon(tx, r);
    return true;
  });
  if (!ok) { res.status(409).json({ error: '다른 곳에서 먼저 처리됐어요. 새로고침해 주세요' }); return; }

  if (r.userId) {
    const when = `${r.date.slice(5)} ${r.time}`;
    const msg: Record<string, [string, string]> = {
      CONFIRMED: ['예약 확정', `${r.shop.name} ${when} 예약이 확정됐어요.`],
      REJECTED: ['예약 불가', `${r.shop.name} ${when} 예약을 받을 수 없대요.${req.body?.memo ? ` (${String(req.body.memo).slice(0, 80)})` : ''}`],
      CANCELLED: ['예약 취소', `${r.shop.name} ${when} 예약이 샵 사정으로 취소됐어요.`],
      COMPLETED: ['이용 완료', `${r.shop.name} 어떠셨어요? 후기를 남겨 주세요.`],
    };
    if (msg[to]) await createNotification(r.userId, `RESERVATION_${to}`, msg[to][0], msg[to][1]);
  }
  res.json({ ok: true, status: to });
});

// ── 후기 ─────────────────────────────────────────────────────────────────────

// POST /api/reservations/:id/review {stars 1~5, content, keywords}
router.post('/:id/review', authenticate, async (req: AuthRequest, res: Response) => {
  const r = await prisma.reservation.findUnique({ where: { id: req.params.id }, include: { review: true } });
  if (!r || r.userId !== req.user!.id) { res.status(404).json({ error: '예약을 찾을 수 없어요' }); return; }
  if (!['CONFIRMED', 'COMPLETED'].includes(r.status) || r.startsAt.getTime() > Date.now()) { res.status(400).json({ error: '방문한 예약에만 후기를 쓸 수 있어요' }); return; }
  if (r.review) { res.status(409).json({ error: '이미 후기를 썼어요' }); return; }
  const stars = parseInt(req.body?.stars, 10);
  const content = String(req.body?.content ?? '').trim();
  if (!(stars >= 1 && stars <= 5)) { res.status(400).json({ error: '별점을 골라 주세요' }); return; }
  if (content.length < 10 || content.length > 1000) { res.status(400).json({ error: '후기는 10자 이상 1000자 이하로 써 주세요' }); return; }
  const keywords = cleanList(req.body?.keywords, REVIEW_KEYWORDS, 8);
  const sub = (v: unknown) => { const n = parseInt(String(v), 10); return n >= 1 && n <= 5 ? n : null; };

  const review = await runTx(async tx => {
    const rv = await tx.shopReview.create({
      data: { shopId: r.shopId, userId: r.userId!, reservationId: r.id, rating: stars * 2, content, keywords: JSON.stringify(keywords),
        scoreService: sub(req.body?.scoreService), scoreCondition: sub(req.body?.scoreCondition), scoreSatisfy: sub(req.body?.scoreSatisfy) },
      include: { user: { select: { nickname: true, email: true, membershipTier: true } } },
    });
    await tx.shop.update({ where: { id: r.shopId }, data: { ratingSum: { increment: stars * 2 }, reviewCount: { increment: 1 } } });
    return rv;
  });
  res.status(201).json(reviewOut(review));
});

export default router;

// 후기 삭제·내 후기 (별도 경로)
export const reviewRouter = Router();

reviewRouter.get('/my', authenticate, async (req: AuthRequest, res: Response) => {
  const rows = await prisma.shopReview.findMany({
    where: { userId: req.user!.id },
    include: { shop: { select: { id: true, name: true, area: true } }, user: { select: { nickname: true, email: true, membershipTier: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(rows.map(r => ({ ...reviewOut(r), shop: r.shop })));
});

reviewRouter.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const rv = await prisma.shopReview.findUnique({ where: { id: req.params.id } });
  if (!rv || (rv.userId !== req.user!.id && req.user!.role !== 'ADMIN')) { res.status(404).json({ error: '후기를 찾을 수 없어요' }); return; }
  await runTx(async tx => {
    const d = await tx.shopReview.deleteMany({ where: { id: rv.id } });
    if (d.count === 1) await tx.shop.update({ where: { id: rv.shopId }, data: { ratingSum: { decrement: rv.rating }, reviewCount: { decrement: 1 } } });
  });
  res.json({ ok: true });
});
