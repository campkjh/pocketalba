import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { safeLinkUrl } from '../lib/validate';
import { videoUpload } from '../middleware/upload';
import { uploadedUrl } from '../lib/storage';

const router = Router();

// GET /api/shorts — public approved, with optional auth for liked state
router.get('/', async (req: AuthRequest, res: Response) => {
  let userId: string | null = null;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { id: string };
      userId = payload.id;
    } catch {}
  }

  const shorts = await prisma.short.findMany({
    where: { status: 'APPROVED' },
    include: {
      user: { select: { businessProfile: { select: { businessName: true } } } },
      ...(userId ? { likedBy: { where: { userId } } } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });

  const result = shorts.map((s: any) => ({
    ...s,
    likedByUser: userId ? (s.likedBy?.length ?? 0) > 0 : false,
    likedBy: undefined,
  }));

  res.json(result);
});

// GET /api/shorts/my — business own shorts
router.get('/my', authenticate, async (req: AuthRequest, res: Response) => {
  const shorts = await prisma.short.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json(shorts);
});

// POST /api/shorts — business upload video
router.post('/', authenticate, requireRole('BUSINESS'), videoUpload.single('video'), async (req: AuthRequest, res: Response) => {
  const { title, description, linkUrl } = req.body;
  if (!title || !linkUrl) { res.status(400).json({ error: '제목과 링크 URL이 필요합니다' }); return; }
  if (!safeLinkUrl(linkUrl)) { res.status(400).json({ error: '링크는 http(s) 주소만 쓸 수 있어요' }); return; }
  const videoUrl = await uploadedUrl(req, 'video', 'video');
  if (!videoUrl) { res.status(400).json({ error: '영상을 업로드하세요' }); return; }

  const short = await prisma.short.create({
    data: {
      userId: req.user!.id,
      title,
      description: description || null,
      linkUrl,
      videoUrl,
    },
  });
  res.status(201).json(short);
});

// POST /api/shorts/:id/like — toggle like (authenticated)
router.post('/:id/like', authenticate, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  const existing = await prisma.shortLike.findUnique({
    where: { shortId_userId: { shortId: id, userId } },
  });

  if (existing) {
    await prisma.$transaction([
      prisma.shortLike.delete({ where: { shortId_userId: { shortId: id, userId } } }),
      prisma.short.update({ where: { id }, data: { likes: { decrement: 1 } } }),
    ]);
    res.json({ liked: false });
  } else {
    await prisma.$transaction([
      prisma.shortLike.create({ data: { shortId: id, userId } }),
      prisma.short.update({ where: { id }, data: { likes: { increment: 1 } } }),
    ]);
    res.json({ liked: true });
  }
});

// POST /api/shorts/:id/view — increment view (public)
router.post('/:id/view', async (req, res) => {
  await prisma.short.update({ where: { id: req.params.id }, data: { views: { increment: 1 } } }).catch(() => {});
  res.json({ ok: true });
});

export default router;
