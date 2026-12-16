import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { balanceOf } from '../lib/credits';

const router = Router();

// 포인트(P): 1P = 1원, 큰 금액은 보너스
const PACKAGES = [
  { credits: 100000, krw: 100000 },
  { credits: 300000, krw: 300000 },
  { credits: 520000, krw: 500000, bonus: 20000 },
  { credits: 1070000, krw: 1000000, bonus: 70000 },
  { credits: 3300000, krw: 3000000, bonus: 300000 },
];

// GET /api/credits/balance
router.get('/balance', authenticate, async (req: AuthRequest, res: Response) => {
  // 원라인 계정이면 원라인 포인트(한 지갑)
  try {
    const b = await balanceOf(req.user!.id);
    res.json({ balance: b.amount, oneline: b.oneline });
  } catch { res.status(503).json({ error: '원라인 포인트에 잠시 연결할 수 없어요' }); }
});

// GET /api/credits/logs
router.get('/logs', authenticate, async (req: AuthRequest, res: Response) => {
  const logs = await prisma.creditLog.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(logs);
});

// GET /api/credits/packages
router.get('/packages', (_req, res) => res.json(PACKAGES));

// POST /api/credits/recharge
router.post('/recharge', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const { amount, note, bankName, bankAccount, depositorName } = req.body;
  if (!PACKAGES.some(p => p.credits === parseInt(amount))) { res.status(400).json({ error: '충전 상품을 골라 주세요' }); return; }
  const me = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { olEmployeeId: true } });
  if (me?.olEmployeeId) { res.status(400).json({ error: '원라인 앱 라운지 마켓에서 포인트를 구매해 주세요', code: 'ONELINE' }); return; }

  const request = await prisma.rechargeRequest.create({
    data: { userId: req.user!.id, amount: parseInt(amount), note, bankName, bankAccount, depositorName } as any,
  });
  res.status(201).json(request);
});

// GET /api/credits/recharge
router.get('/recharge', authenticate, async (req: AuthRequest, res: Response) => {
  const requests = await prisma.rechargeRequest.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json(requests);
});

// POST /api/credits/apply-coupon
router.post('/apply-coupon', authenticate, async (req: AuthRequest, res: Response) => {
  const { code } = req.body;
  if (!code) { res.status(400).json({ error: '쿠폰 코드를 입력하세요' }); return; }

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.isActive) { res.status(404).json({ error: '유효하지 않은 쿠폰입니다' }); return; }
  if (coupon.expiresAt && coupon.expiresAt < new Date()) { res.status(400).json({ error: '만료된 쿠폰입니다' }); return; }
  if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) { res.status(400).json({ error: '사용 한도를 초과한 쿠폰입니다' }); return; }

  const alreadyUsed = await prisma.couponUsage.findFirst({ where: { couponId: coupon.id, userId: req.user!.id } });
  if (alreadyUsed) { res.status(409).json({ error: '이미 사용한 쿠폰입니다' }); return; }

  res.json({ coupon: { id: coupon.id, type: coupon.type, value: coupon.value, description: coupon.description } });
});

export default router;
