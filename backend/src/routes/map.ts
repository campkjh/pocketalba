import { Router, Response, Request } from 'express';
import prisma from '../lib/prisma';
import { balanceOf } from '../lib/credits';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/map/markers — public, all active map settings
router.get('/markers', async (_req: Request, res: Response) => {
  const markers = await prisma.mapSetting.findMany({
    where: { isActive: true, NOT: { lat: 0, lng: 0 } },
    include: {
      businessProfile: {
        select: {
          businessName: true,
          industry: true,
          businessAddress: true,
          contactNumber: true,
          kakaoId: true,
          telegramId: true,
          jobPosts: {
            where: { status: 'APPROVED' },
            select: { id: true, title: true },
            take: 3,
          },
        },
      },
    },
  });
  res.json(markers);
});

// GET /api/map/my — business: get own setting
router.get('/my', authenticate, async (req: AuthRequest, res: Response) => {
  const bp = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!bp) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const setting = await prisma.mapSetting.findUnique({ where: { businessProfileId: bp.id } });
  const balance = await balanceOf(req.user!.id).catch(() => ({ amount: 0, oneline: false }));
  const cfg1 = await prisma.systemConfig.findUnique({ where: { key: 'map_credit_cost_per_hour' } });
  const cfg2 = await prisma.systemConfig.findUnique({ where: { key: 'map_billing_interval_minutes' } });

  res.json({
    setting,
    balance: balance?.amount ?? 0,
    costPerInterval: cfg1 ? parseInt(cfg1.value) : 5,
    intervalMinutes: cfg2 ? parseInt(cfg2.value) : 60,
  });
});

// PUT /api/map/my — business: upsert setting
router.put('/my', authenticate, async (req: AuthRequest, res: Response) => {
  const bp = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!bp) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const { lat, lng, markerTitle, markerDesc, isActive } = req.body;

  if (isActive) {
    // check credit balance
    const balance = await balanceOf(req.user!.id).catch(() => null);
    if (!balance || balance.amount <= 0) {
      res.status(400).json({ error: '크레딧이 부족합니다. 충전 후 활성화하세요.' });
      return;
    }
  }

  const setting = await prisma.mapSetting.upsert({
    where: { businessProfileId: bp.id },
    update: {
      lat: lat !== undefined ? parseFloat(lat) : undefined,
      lng: lng !== undefined ? parseFloat(lng) : undefined,
      markerTitle: markerTitle ?? undefined,
      markerDesc: markerDesc ?? undefined,
      isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      // Reset lastChargedAt when activating so first charge happens after full interval
      ...(isActive === true ? { lastChargedAt: new Date() } : {}),
    },
    create: {
      businessProfileId: bp.id,
      lat: parseFloat(lat) || 0,
      lng: parseFloat(lng) || 0,
      markerTitle: markerTitle || bp.businessName || '',
      markerDesc: markerDesc || '',
      isActive: Boolean(isActive),
      lastChargedAt: isActive ? new Date() : null,
    },
  });

  res.json(setting);
});

export default router;
