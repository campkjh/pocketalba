import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { createNotification } from '../lib/notifications';
import { cleanHtml, idList, pageParams } from '../lib/validate';

const router = Router();

const JOB_INCLUDE = {
  businessProfile: { select: { businessName: true, contactNumber: true, kakaoId: true, lineId: true, telegramId: true, businessAddress: true } },
  companyImages: { orderBy: { order: 'asc' as const } },
  keywords: { include: { keyword: true } },
  benefits: { include: { keyword: true } },
  _count: { select: { scraps: true, comments: true } },
};

// GET /api/jobs — public approved jobs
router.get('/', async (req, res) => {
  const { industry, city, salary, keyword } = req.query as Record<string, string>;
  const { page, limit, skip } = pageParams(req.query.page, req.query.limit);

  const where: any = { status: 'APPROVED' };
  if (industry) where.industry = industry;
  if (city) {
    // '경기,수원,성남' 처럼 여러 개 → 그중 하나라도 포함
    const cities = city.split(',').map(c => c.trim()).filter(Boolean).slice(0, 30);
    where.AND = [...(where.AND ?? []), { OR: cities.map(c => ({ regionCity: { contains: c } })) }];
  }
  if (salary) where.salaryType = salary;
  if (keyword) {
    where.OR = [
      { title: { contains: keyword } },
      { description: { contains: keyword } },
      { keywords: { some: { keyword: { name: { contains: keyword } } } } },
    ];
  }

  const [jobs, total] = await Promise.all([
    prisma.jobPost.findMany({
      where,
      include: { ...JOB_INCLUDE },
      orderBy: [{ jumpedAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.jobPost.count({ where }),
  ]);

  res.json({ jobs, total, page, limit });
});

// GET /api/jobs/my/posts — business
router.get('/my/posts', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const jobs = await prisma.jobPost.findMany({
    where: { businessProfileId: profile.id },
    include: { ...JOB_INCLUDE, jumpSetting: true, _count: { select: { applications: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(jobs);
});

// GET /api/jobs/my/posts/:id — business (edit, any status)
router.get('/my/posts/:id', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const job = await prisma.jobPost.findUnique({
    where: { id: req.params.id },
    include: { ...JOB_INCLUDE, jumpSetting: true },
  });
  if (!job || job.businessProfileId !== profile.id) { res.status(404).json({ error: '공고 없음' }); return; }
  res.json(job);
});

// GET /api/jobs/my/applications — user
router.get('/my/applications', authenticate, requireRole('USER'), async (req: AuthRequest, res: Response) => {
  const apps = await prisma.jobApplication.findMany({
    where: { userId: req.user!.id },
    include: { jobPost: { select: { id: true, title: true, status: true, regionCity: true, mainImage: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(apps);
});

// GET /api/jobs/keywords — public, returns active keywords
router.get('/keywords', async (_req, res) => {
  const keywords = await prisma.keyword.findMany({
    where: { isActive: true },
    orderBy: [{ type: 'asc' }, { order: 'asc' }],
  });
  res.json(keywords);
});

// GET /api/jobs/:id — public (approved only), also increments view
router.get('/:id', async (req, res) => {
  const job = await prisma.jobPost.findUnique({
    where: { id: req.params.id },
    include: { ...JOB_INCLUDE },
  });
  if (!job || job.status !== 'APPROVED') { res.status(404).json({ error: '공고 없음' }); return; }

  // Async stat update
  const today = new Date().toISOString().split('T')[0];
  prisma.jobPost.update({ where: { id: job.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});
  prisma.jobStat.upsert({
    where: { jobPostId_date: { jobPostId: job.id, date: today } },
    update: { views: { increment: 1 } },
    create: { jobPostId: job.id, date: today, views: 1 },
  }).catch(() => {});

  res.json(job);
});

// POST /api/jobs — business only
router.post('/',
  authenticate,
  requireRole('BUSINESS'),
  upload.fields([{ name: 'mainImage', maxCount: 1 }, { name: 'companyImages', maxCount: 10 }]),
  async (req: AuthRequest, res: Response) => {
    const files = req.files as Record<string, Express.Multer.File[]>;
    const { title, salaryType, salaryMin, salaryMax, employmentType, regionCity, regionDetail, industry, description, keywordIds, benefitIds } = req.body;

    if (!title || !salaryType || !employmentType || !regionCity || !regionDetail || !industry || !description) {
      res.status(400).json({ error: '필수 항목 누락' }); return;
    }

    const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
    if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

    const cfg = await prisma.systemConfig.findMany({ where: { key: { in: ['job_post_duration_days', 'job_post_credit_cost'] } } });
    const cfgMap = Object.fromEntries(cfg.map((c: { key: string; value: string }) => [c.key, parseInt(c.value)]));
    const durationDays = cfgMap.job_post_duration_days ?? 14;
    const creditCost = cfgMap.job_post_credit_cost ?? 100;

    const mainImageFile = files?.mainImage?.[0];
    const companyImageFiles = files?.companyImages || [];

    // 화면은 keywords/benefits(JSON)로 보내서 예전엔 키워드가 저장 안 됐음 → 둘 다 받음
    const parsedKeywords = idList(keywordIds, req.body.keywords);
    const parsedBenefits = idList(benefitIds, req.body.benefits);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    const job = await prisma.jobPost.create({
      data: {
        businessProfileId: profile.id,
        title, salaryType,
        salaryMin: salaryMin ? parseInt(salaryMin) : null,
        salaryMax: salaryMax ? parseInt(salaryMax) : null,
        employmentType, regionCity, regionDetail, industry, description: cleanHtml(description),
        mainImage: mainImageFile ? `/uploads/${mainImageFile.filename}` : null,
        status: 'SUBMITTED',
        durationDays,
        creditCost,
        expiresAt,
        companyImages: { create: companyImageFiles.map((f, i) => ({ url: `/uploads/${f.filename}`, order: i })) },
        keywords: { create: parsedKeywords.map(id => ({ keywordId: id })) },
        benefits: { create: parsedBenefits.map(id => ({ keywordId: id })) },
      },
      include: { ...JOB_INCLUDE },
    });

    await createNotification(req.user!.id, 'JOB_SUBMITTED', '공고 제출됨', `'${job.title}' 공고가 검토 중입니다.`);
    res.status(201).json(job);
  }
);

// PATCH /api/jobs/:id — business only
router.patch('/:id',
  authenticate,
  requireRole('BUSINESS'),
  upload.fields([{ name: 'mainImage', maxCount: 1 }, { name: 'companyImages', maxCount: 10 }]),
  async (req: AuthRequest, res: Response) => {
    const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
    if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

    const job = await prisma.jobPost.findUnique({ where: { id: req.params.id } });
    if (!job || job.businessProfileId !== profile.id) { res.status(404).json({ error: '공고 없음' }); return; }
    if (!['DRAFT', 'REJECTED'].includes(job.status)) { res.status(400).json({ error: 'DRAFT 또는 REJECTED 상태만 수정 가능합니다' }); return; }

    const files = req.files as Record<string, Express.Multer.File[]>;
    const { title, salaryType, salaryMin, salaryMax, employmentType, regionCity, regionDetail, industry, description, keywordIds, benefitIds } = req.body;
    const mainImageFile = files?.mainImage?.[0];
    const companyImageFiles = files?.companyImages || [];
    // 화면은 keywords/benefits(JSON)로 보내서 예전엔 키워드가 저장 안 됐음 → 둘 다 받음
    const parsedKeywords = idList(keywordIds, req.body.keywords);
    const parsedBenefits = idList(benefitIds, req.body.benefits);

    const updated = await prisma.jobPost.update({
      where: { id: req.params.id },
      data: {
        title: title || undefined,
        salaryType: salaryType || undefined,
        salaryMin: salaryMin ? parseInt(salaryMin) : undefined,
        salaryMax: salaryMax ? parseInt(salaryMax) : undefined,
        mainImage: mainImageFile ? `/uploads/${mainImageFile.filename}` : undefined,
        employmentType: employmentType || undefined,
        regionCity: regionCity || undefined,
        regionDetail: regionDetail || undefined,
        industry: industry || undefined,
        description: description ? cleanHtml(description) : undefined,
        status: 'SUBMITTED',
        ...(parsedKeywords.length > 0 && {
          keywords: { deleteMany: {}, create: parsedKeywords.map(id => ({ keywordId: id })) },
        }),
        ...(parsedBenefits.length > 0 && {
          benefits: { deleteMany: {}, create: parsedBenefits.map(id => ({ keywordId: id })) },
        }),
        ...(companyImageFiles.length > 0 && {
          companyImages: { deleteMany: {}, create: companyImageFiles.map((f, i) => ({ url: `/uploads/${f.filename}`, order: i })) },
        }),
      },
      include: { ...JOB_INCLUDE },
    });

    res.json(updated);
  }
);

// POST /api/jobs/:id/apply — user
router.post('/:id/apply', authenticate, requireRole('USER'), async (req: AuthRequest, res: Response) => {
  const job = await prisma.jobPost.findUnique({ where: { id: req.params.id } });
  if (!job || job.status !== 'APPROVED') { res.status(404).json({ error: '공고 없음' }); return; }

  try {
    const app = await prisma.jobApplication.create({
      data: { userId: req.user!.id, jobPostId: job.id, message: req.body.message },
    });
    const today = new Date().toISOString().split('T')[0];
    await Promise.all([
      prisma.jobPost.update({ where: { id: job.id }, data: { applicationCount: { increment: 1 } } }),
      prisma.jobStat.upsert({
        where: { jobPostId_date: { jobPostId: job.id, date: today } },
        update: { applies: { increment: 1 } },
        create: { jobPostId: job.id, date: today, applies: 1 },
      }),
    ]);
    res.status(201).json(app);
  } catch {
    res.status(409).json({ error: '이미 지원한 공고입니다' });
  }
});

// GET /api/jobs/:id/stats — business
router.get('/:id/stats', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const job = await prisma.jobPost.findUnique({ where: { id: req.params.id } });
  if (!job || job.businessProfileId !== profile.id) { res.status(404).json({ error: '공고 없음' }); return; }

  const stats = await prisma.jobStat.findMany({
    where: { jobPostId: job.id },
    orderBy: { date: 'asc' },
    take: 30,
  });
  res.json({ stats, total: { views: job.viewCount, clicks: job.clickCount, applications: job.applicationCount } });
});

export default router;
