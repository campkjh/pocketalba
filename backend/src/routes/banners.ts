import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { InsufficientCreditsError, runTx, spendCredits } from '../lib/credits';
import { safeLinkUrl } from '../lib/validate';
import { uploadedUrl } from '../lib/storage';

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
  if (!position) { res.status(400).json({ error: '위치와 이미지가 필요합니다' }); return; }
  if (!['TOP', 'SIDE', 'HERO_SLIDE'].includes(position)) { res.status(400).json({ error: '올바른 위치를 선택하세요' }); return; }
  if (position === 'HERO_SLIDE' && (!title || !subtitle)) { res.status(400).json({ error: '슬라이드 배너는 타이틀과 서브타이틀이 필요합니다' }); return; }

  const keyMap: Record<string, string> = {
    TOP: 'banner_top_credit_cost',
    SIDE: 'banner_side_credit_cost',
    HERO_SLIDE: 'banner_hero_slide_credit_cost',
  };
  const cfg = await prisma.systemConfig.findUnique({ where: { key: keyMap[position] } });
  const cost = cfg ? parseInt(cfg.value) : (position === 'HERO_SLIDE' ? 200 : 30);

  const link = safeLinkUrl(linkUrl);
  if (link === undefined) { res.status(400).json({ error: '링크는 http(s) 주소만 쓸 수 있어요' }); return; }
  const imageUrl = await uploadedUrl(req, 'image');
  if (!imageUrl) { res.status(400).json({ error: '위치와 이미지가 필요합니다' }); return; }

  try {
    const banner = await runTx(async tx => {
      const b = await tx.banner.create({
        data: {
          userId: req.user!.id,
          position,
          imageUrl,
          linkUrl: link,
          title: title || null,
          subtitle: subtitle || null,
          creditCost: cost,
        },
      });
      await spendCredits(tx, req.user!.id, cost, { type: 'BANNER', note: `배너 ${position}`, bannerId: b.id });
      return b;
    });
    res.status(201).json(banner);
  } catch (e) {
    if (e instanceof InsufficientCreditsError) { res.status(402).json({ error: e.message }); return; }
    throw e;
  }
});

export default router;
