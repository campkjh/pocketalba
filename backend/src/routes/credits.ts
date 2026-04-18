import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

const PACKAGES = [
  { credits: 100,  krw: 100000 },
  { credits: 200,  krw: 200000 },
  { credits: 300,  krw: 280000 },
  { credits: 500,  krw: 450000 },
  { credits: 1000, krw: 850000 },
];

// GET /api/credits/balance
router.get('/balance', authenticate, async (req: AuthRequest, res: Response) => {
  const balance = await prisma.creditBalance.findUnique({ where: { userId: req.user!.id } });
  res.json({ balance: balance?.amount ?? 0 });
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
  if (!amount || parseInt(amount) < 1) { res.status(400).json({ error: '유효한 금액을 입력하세요' }); return; }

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
