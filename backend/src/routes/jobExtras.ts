// 공고 부가 기능: 지역별 순위·지역 집계·찜(스크랩)·후기댓글
// /api/jobs 에 jobs.ts 보다 먼저 연결 → '/:id' 보다 앞에서 처리됨
import { Router, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { jobPricing } from '../lib/jobPricing';

const router = Router();

const CARD_SELECT = {
  id: true, title: true, industry: true, salaryType: true, salaryMin: true, salaryMax: true,
  regionCity: true, regionDetail: true, mainImage: true, jumpedAt: true, viewCount: true, createdAt: true,
  businessProfile: { select: { businessName: true, contactNumber: true } },
  _count: { select: { scraps: true, comments: true } },
} as const;

function optionalUserId(req: AuthRequest): string | null {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer ')) return null;
  try {
    return (jwt.verify(h.slice(7), process.env.JWT_SECRET!) as { id: string }).id;
  } catch {
    return null;
  }
}

// GET /api/jobs/ranking?city=서울&industry=KARAOKE — 상위 21개 (점프 최신순 → 조회수)
router.get('/ranking', async (req, res) => {
  const { city, industry } = req.query as Record<string, string | undefined>;
  const where: any = { status: 'APPROVED' };
  if (city) {
    // '경기,수원,성남' 처럼 여러 개 → 그중 하나라도 포함
    const cities = city.split(',').map(c => c.trim()).filter(Boolean).slice(0, 30);
    where.AND = [...(where.AND ?? []), { OR: cities.map(c => ({ regionCity: { contains: c } })) }];
  }
  if (industry) where.industry = industry;
  const jobs = await prisma.jobPost.findMany({
    where,
    select: CARD_SELECT,
    orderBy: [{ jumpedAt: { sort: 'desc', nulls: 'last' } }, { viewCount: 'desc' }],
    take: 21,
  });
  res.json(jobs);
});

// GET /api/jobs/regions — 지역별 공고 수
router.get('/pricing', async (_req, res) => {
  res.json(await jobPricing());
});

router.get('/regions', async (_req, res) => {
  const rows = await prisma.jobPost.groupBy({
    by: ['regionCity'],
    where: { status: 'APPROVED' },
    _count: { _all: true },
  });
  res.json(rows.map(r => ({ city: r.regionCity, count: r._count._all })));
});

// GET /api/jobs/my/scraps — 내가 찜한 공고
router.get('/my/scraps', authenticate, async (req: AuthRequest, res: Response) => {
  const scraps = await prisma.jobScrap.findMany({
    where: { userId: req.user!.id, jobPost: { status: 'APPROVED' } },
    include: { jobPost: { select: CARD_SELECT } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json(scraps.map(s => s.jobPost));
});

// GET /api/jobs/:id/scrap — 찜 여부 + 개수 (로그인 안 해도 개수는 줌)
router.get('/:id/scrap', async (req: AuthRequest, res) => {
  const userId = optionalUserId(req);
  const [count, mine] = await Promise.all([
    prisma.jobScrap.count({ where: { jobPostId: req.params.id } }),
    userId
      ? prisma.jobScrap.findUnique({ where: { userId_jobPostId: { userId, jobPostId: req.params.id } } })
      : Promise.resolve(null),
  ]);
  res.json({ count, scrapped: !!mine });
});

// POST /api/jobs/:id/scrap — 찜 토글
router.post('/:id/scrap', authenticate, async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const jobPostId = req.params.id;
  const job = await prisma.jobPost.findUnique({ where: { id: jobPostId }, select: { status: true } });
  if (!job || job.status !== 'APPROVED') { res.status(404).json({ error: '공고 없음' }); return; }

  const existing = await prisma.jobScrap.findUnique({ where: { userId_jobPostId: { userId, jobPostId } } });
  if (existing) {
    await prisma.jobScrap.delete({ where: { id: existing.id } });
  } else {
    // 동시에 두 번 눌러도 unique 제약으로 한 줄만 남음
    await prisma.jobScrap.create({ data: { userId, jobPostId } }).catch(() => {});
  }
  const count = await prisma.jobScrap.count({ where: { jobPostId } });
  res.json({ scrapped: !existing, count });
});

const COMMENTS_PER_PAGE = 10;

// GET /api/jobs/:id/comments?page=1
router.get('/:id/comments', async (req, res) => {
  const page = Math.max(1, parseInt(String(req.query.page || '1')) || 1);
  const where = { jobPostId: req.params.id };
  const [comments, total] = await Promise.all([
    prisma.jobComment.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * COMMENTS_PER_PAGE,
      take: COMMENTS_PER_PAGE,
      select: { id: true, content: true, createdAt: true, userId: true, user: { select: { nickname: true } } },
    }),
    prisma.jobComment.count({ where }),
  ]);
  res.json({
    comments: comments.map(c => ({
      id: c.id, content: c.content, createdAt: c.createdAt, userId: c.userId,
      nickname: c.user.nickname || '익명',
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / COMMENTS_PER_PAGE)),
  });
});

// POST /api/jobs/:id/comments — 로그인한 회원만
router.post('/:id/comments', authenticate, async (req: AuthRequest, res: Response) => {
  const content = String(req.body?.content ?? '').trim();
  if (!content) { res.status(400).json({ error: '내용을 입력해 주세요' }); return; }
  if (content.length > 500) { res.status(400).json({ error: '500자까지 쓸 수 있어요' }); return; }

  const job = await prisma.jobPost.findUnique({ where: { id: req.params.id }, select: { status: true } });
  if (!job || job.status !== 'APPROVED') { res.status(404).json({ error: '공고 없음' }); return; }

  const c = await prisma.jobComment.create({
    data: { jobPostId: req.params.id, userId: req.user!.id, content },
    select: { id: true, content: true, createdAt: true, userId: true, user: { select: { nickname: true } } },
  });
  res.status(201).json({ id: c.id, content: c.content, createdAt: c.createdAt, userId: c.userId, nickname: c.user.nickname || '익명' });
});

// DELETE /api/jobs/comments/:commentId — 본인 또는 관리자
router.delete('/comments/:commentId', authenticate, async (req: AuthRequest, res: Response) => {
  const c = await prisma.jobComment.findUnique({ where: { id: req.params.commentId } });
  if (!c) { res.status(404).json({ error: '댓글 없음' }); return; }
  if (c.userId !== req.user!.id && req.user!.role !== 'ADMIN') { res.status(403).json({ error: '권한 없음' }); return; }
  await prisma.jobComment.delete({ where: { id: c.id } });
  res.json({ ok: true });
});

export default router;
