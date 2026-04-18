import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

// GET /api/banners — public approved
router.get('/', async (req, res) => {
  const { position } = req.query as { position?: string };
  const where: any = { status: 'APPROVED' };
  if (position) where.position = position;
  const banners = await prisma.banner.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json(banners);
});

// GET /api/banners/my
router.get('/my', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const banners = await prisma.banner.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' } });
  res.json(banners);
});

// POST /api/banners
router.post('/', authenticate, requireRole('BUSINESS'), upload.single('image'), async (req: AuthRequest, res: Response) => {
  const { position, linkUrl, title, subtitle } = req.body;
  if (!position || !req.file) { res.status(400).json({ error: '위치와 이미지가 필요합니다' }); return; }
  if (!['TOP', 'SIDE', 'HERO_SLIDE'].includes(position)) { res.status(400).json({ error: '올바른 위치를 선택하세요' }); return; }
  if (position === 'HERO_SLIDE' && (!title || !subtitle)) { res.status(400).json({ error: '슬라이드 배너는 타이틀과 서브타이틀이 필요합니다' }); return; }

  const keyMap: Record<string, string> = {
    TOP: 'banner_top_credit_cost',
    SIDE: 'banner_side_credit_cost',
    HERO_SLIDE: 'banner_hero_slide_credit_cost',
  };
  const cfg = await prisma.systemConfig.findUnique({ where: { key: keyMap[position] } });
  const cost = cfg ? parseInt(cfg.value) : (position === 'HERO_SLIDE' ? 200 : 30);

  const balance = await prisma.creditBalance.findUnique({ where: { userId: req.user!.id } });
  if (!balance || balance.amount < cost) { res.status(402).json({ error: '크레딧이 부족합니다' }); return; }

  const newBalance = balance.amount - cost;

  const [banner] = await prisma.$transaction([
    prisma.banner.create({
      data: {
        userId: req.user!.id,
        position,
        imageUrl: `/uploads/${req.file.filename}`,
        linkUrl: linkUrl || null,
        title: title || null,
        subtitle: subtitle || null,
        creditCost: cost,
      },
    }),
    prisma.creditBalance.update({ where: { userId: req.user!.id }, data: { amount: newBalance } }),
    prisma.creditLog.create({
      data: { userId: req.user!.id, type: 'BANNER', amount: -cost, balanceAfter: newBalance, note: `배너 ${position}` },
    }),
  ]);

  res.status(201).json(banner);
});

export default router;
