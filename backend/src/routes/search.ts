import { Router } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { optionalUserId, pageParams } from '../lib/validate';

const router = Router();
const db = prisma as any;

// GET /api/search/popular — top 10 searched keywords
router.get('/popular', async (_req, res) => {
  const results = await db.searchLog.groupBy({
    by: ['keyword'],
    _count: { keyword: true },
    orderBy: { _count: { keyword: 'desc' } },
    take: 10,
  });
  res.json(results.map((r: any) => ({ keyword: r.keyword, count: r._count.keyword })));
});

// GET /api/search/history — user's last 10 searches (requires auth)
router.get('/history', authenticate, async (req: AuthRequest, res) => {
  const logs = await db.searchLog.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 10,
    distinct: ['keyword'],
  });
  res.json(logs.map((l: any) => l.keyword));
});

// GET /api/search?q=...&industry=...&city=...&salary=...&keyword=...&salaryMin=...&salaryMax=...&keywordId=...
router.get('/', async (req, res) => {
  const { q, industry, city, salary, keyword, keywordId, salaryMin, salaryMax } = req.query as Record<string, string>;
  const { page, limit, skip } = pageParams(req.query.page, req.query.limit);

  const where: any = { status: 'APPROVED' };

  if (industry) where.industry = industry;
  if (city) where.regionCity = { contains: city };
  if (salary) where.salaryType = salary;
  if (salaryMin && Number.isFinite(parseInt(salaryMin))) where.salaryMin = { gte: parseInt(salaryMin) };
  if (salaryMax && Number.isFinite(parseInt(salaryMax))) where.salaryMax = { lte: parseInt(salaryMax) };
  if (keywordId) where.keywords = { some: { keywordId } };

  const searchTerm = q || keyword;
  if (searchTerm) {
    where.OR = [
      { title: { contains: searchTerm } },
      { description: { contains: searchTerm } },
      { regionCity: { contains: searchTerm } },
      { keywords: { some: { keyword: { name: { contains: searchTerm } } } } },
      { benefits: { some: { keyword: { name: { contains: searchTerm } } } } },
    ];

    // Log the search (fire and forget)
    const userId = optionalUserId(req);
    db.searchLog.create({ data: { userId, keyword: searchTerm } }).catch(() => {});
  }

  const [jobs, total] = await Promise.all([
    prisma.jobPost.findMany({
      where,
      include: {
        businessProfile: { select: { businessName: true } },
        keywords: { include: { keyword: true } },
        benefits: { include: { keyword: true } },
        companyImages: { take: 1, orderBy: { order: 'asc' } },
      },
      orderBy: [{ jumpedAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.jobPost.count({ where }),
  ]);

  res.json({ jobs, total, page, limit, query: searchTerm });
});

export default router;
