import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';
import { calculateLevel } from '../lib/levels';
import { upload } from '../middleware/upload';

const router = Router();
router.use(authenticate, requireRole('ADMIN'));

// ── Jobs ──────────────────────────────────────────────────────────────────────
router.get('/jobs', async (_req, res) => {
  const jobs = await prisma.jobPost.findMany({
    include: { businessProfile: { select: { businessName: true, emailId: true, emailDomain: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(jobs);
});

router.patch('/jobs/:id/approve', async (req, res) => {
  const job = await prisma.jobPost.update({
    where: { id: req.params.id },
    data: { status: 'APPROVED', rejectionReason: null },
    include: { businessProfile: true },
  });
  await createNotification(job.businessProfile.userId, 'JOB_APPROVED', '공고 승인됨', `'${job.title}' 공고가 승인되었습니다.`);
  res.json(job);
});

router.patch('/jobs/:id/reject', async (req, res) => {
  const { reason } = req.body;
  const job = await prisma.jobPost.update({
    where: { id: req.params.id },
    data: { status: 'REJECTED', rejectionReason: reason || '미입력' },
    include: { businessProfile: true },
  });
  await createNotification(job.businessProfile.userId, 'JOB_REJECTED', '공고 반려됨', `'${job.title}' 공고가 반려되었습니다. 사유: ${reason}`);
  res.json(job);
});

// ── Banners ───────────────────────────────────────────────────────────────────
// POST /admin/banners — admin creates banner directly (auto-approved, no credit cost)
router.post('/banners', upload.single('image'), async (req: AuthRequest, res: Response) => {
  const { position, linkUrl, title, subtitle } = req.body;
  if (!req.file) { res.status(400).json({ error: '이미지를 업로드하세요' }); return; }
  if (!['TOP', 'SIDE', 'HERO_SLIDE'].includes(position)) { res.status(400).json({ error: '위치는 TOP, SIDE, 또는 HERO_SLIDE' }); return; }
  if (position === 'HERO_SLIDE' && (!title || !subtitle)) { res.status(400).json({ error: '슬라이드 배너는 타이틀과 서브타이틀이 필요합니다' }); return; }

  const banner = await prisma.banner.create({
    data: {
      userId: req.user!.id,
      position,
      imageUrl: `/uploads/${req.file.filename}`,
      linkUrl: linkUrl || null,
      title: title || null,
      subtitle: subtitle || null,
      creditCost: 0,
      status: 'APPROVED',
    },
  });
  res.json(banner);
});

router.delete('/banners/:id', async (req, res) => {
  await prisma.banner.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

router.get('/banners', async (_req, res) => {
  const banners = await prisma.banner.findMany({
    include: { user: { select: { email: true, businessProfile: { select: { businessName: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(banners);
});

router.patch('/banners/:id/approve', async (req, res) => {
  const banner = await prisma.banner.update({ where: { id: req.params.id }, data: { status: 'APPROVED' } });
  await createNotification(banner.userId, 'BANNER_APPROVED', '배너 승인됨', '배너가 승인되어 게재 중입니다.');
  res.json(banner);
});

router.patch('/banners/:id/reject', async (req: AuthRequest, res: Response) => {
  const { reason } = req.body;
  const banner = await prisma.banner.findUnique({ where: { id: req.params.id } });
  if (!banner) { res.status(404).json({ error: '배너 없음' }); return; }

  const balance = await prisma.creditBalance.findUnique({ where: { userId: banner.userId } });
  const newBalance = (balance?.amount ?? 0) + banner.creditCost;

  await prisma.$transaction([
    prisma.banner.update({ where: { id: banner.id }, data: { status: 'REJECTED', rejectionReason: reason } }),
    prisma.creditBalance.upsert({ where: { userId: banner.userId }, update: { amount: newBalance }, create: { userId: banner.userId, amount: newBalance } }),
    prisma.creditLog.create({ data: { userId: banner.userId, type: 'REFUND', amount: banner.creditCost, balanceAfter: newBalance, bannerId: banner.id, note: '배너 반려 환불' } }),
  ]);

  await createNotification(banner.userId, 'BANNER_REJECTED', '배너 반려됨', `배너가 반려되었습니다. ${banner.creditCost} 크레딧이 환불되었습니다.`);
  res.json({ message: '반려 및 환불 완료' });
});

// ── Users ─────────────────────────────────────────────────────────────────────
router.get('/users', async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true, role: true, email: true, isActive: true, createdAt: true, updatedAt: true,
      businessProfile: true,
      creditBalance: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(users);
});

router.patch('/users/:id/toggle-active', async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) { res.status(404).json({ error: '사용자 없음' }); return; }
  const updated = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: !user.isActive } });
  res.json({ isActive: updated.isActive });
});

// ── Credits ───────────────────────────────────────────────────────────────────
router.get('/recharge-requests', async (_req, res) => {
  const requests = await prisma.rechargeRequest.findMany({
    include: { user: { select: { email: true, businessProfile: { select: { businessName: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(requests);
});

router.patch('/recharge-requests/:id/approve', async (req: AuthRequest, res: Response) => {
  const request = await prisma.rechargeRequest.findUnique({ where: { id: req.params.id } });
  if (!request || request.status !== 'PENDING') { res.status(404).json({ error: '요청 없음' }); return; }

  const balance = await prisma.creditBalance.findUnique({ where: { userId: request.userId } });
  const newBalance = (balance?.amount ?? 0) + request.amount;

  await prisma.$transaction([
    prisma.rechargeRequest.update({ where: { id: request.id }, data: { status: 'APPROVED', adminNote: req.body.note } }),
    prisma.creditBalance.upsert({ where: { userId: request.userId }, update: { amount: newBalance }, create: { userId: request.userId, amount: newBalance } }),
    prisma.creditLog.create({ data: { userId: request.userId, type: 'RECHARGE', amount: request.amount, balanceAfter: newBalance, note: '충전 승인' } }),
  ]);

  // Update business profile level
  const profile = await prisma.businessProfile.findUnique({ where: { userId: request.userId } });
  if (profile) {
    const totalCharged = profile.totalCharged + request.amount;
    const level = calculateLevel(totalCharged);
    await prisma.businessProfile.update({ where: { userId: request.userId }, data: { totalCharged, level } });
  }

  await createNotification(request.userId, 'RECHARGE_APPROVED', '충전 완료', `${request.amount} 크레딧이 충전되었습니다.`);
  res.json({ message: '승인 완료', newBalance });
});

router.patch('/recharge-requests/:id/reject', async (req, res) => {
  const request = await prisma.rechargeRequest.update({
    where: { id: req.params.id },
    data: { status: 'REJECTED', adminNote: req.body.note },
  });
  await createNotification(request.userId, 'RECHARGE_REJECTED', '충전 반려됨', '충전 요청이 반려되었습니다.');
  res.json(request);
});

router.post('/credits/adjust', async (req: AuthRequest, res: Response) => {
  const { userId, amount, note } = req.body;
  if (!userId || amount === undefined) { res.status(400).json({ error: 'userId와 amount 필요' }); return; }

  const balance = await prisma.creditBalance.findUnique({ where: { userId } });
  const newBalance = Math.max(0, (balance?.amount ?? 0) + parseInt(amount));

  await prisma.$transaction([
    prisma.creditBalance.upsert({ where: { userId }, update: { amount: newBalance }, create: { userId, amount: newBalance } }),
    prisma.creditLog.create({ data: { userId, type: 'ADMIN_ADJUST', amount: parseInt(amount), balanceAfter: newBalance, note: note || '관리자 조정' } }),
  ]);

  res.json({ newBalance });
});

// ── Keywords ──────────────────────────────────────────────────────────────────
router.get('/keywords', async (_req, res) => {
  const keywords = await prisma.keyword.findMany({ orderBy: [{ type: 'asc' }, { order: 'asc' }] });
  res.json(keywords);
});

router.post('/keywords', async (req, res) => {
  const { name, type } = req.body;
  if (!name || !type) { res.status(400).json({ error: 'name과 type 필요' }); return; }
  const keyword = await prisma.keyword.create({ data: { name, type } });
  res.status(201).json(keyword);
});

router.patch('/keywords/:id', async (req, res) => {
  const { name, isActive, order } = req.body;
  const keyword = await prisma.keyword.update({
    where: { id: req.params.id },
    data: { name: name || undefined, isActive: isActive !== undefined ? Boolean(isActive) : undefined, order: order !== undefined ? parseInt(order) : undefined },
  });
  res.json(keyword);
});

router.delete('/keywords/:id', async (req, res) => {
  await prisma.keyword.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ── Coupons ───────────────────────────────────────────────────────────────────
router.get('/coupons', async (_req, res) => {
  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(coupons);
});

router.post('/coupons', async (req, res) => {
  const { code, type, value, description, usageLimit, expiresAt } = req.body;
  if (!code || !type || value === undefined) { res.status(400).json({ error: '필수 항목 누락' }); return; }
  const coupon = await prisma.coupon.create({
    data: { code, type, value: parseInt(value), description, usageLimit: usageLimit ? parseInt(usageLimit) : null, expiresAt: expiresAt ? new Date(expiresAt) : null },
  });
  res.status(201).json(coupon);
});

router.patch('/coupons/:id', async (req, res) => {
  const { isActive } = req.body;
  const coupon = await prisma.coupon.update({ where: { id: req.params.id }, data: { isActive: Boolean(isActive) } });
  res.json(coupon);
});

// ── Shorts ────────────────────────────────────────────────────────────────────
router.get('/shorts', async (_req, res) => {
  const shorts = await prisma.short.findMany({
    include: { user: { select: { email: true, businessProfile: { select: { businessName: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(shorts);
});

router.patch('/shorts/:id/approve', async (req, res) => {
  const short = await prisma.short.update({ where: { id: req.params.id }, data: { status: 'APPROVED' } });
  await createNotification(short.userId, 'SHORT_APPROVED', '꿀템공유 승인됨', `'${short.title}' 영상이 승인되어 게재 중입니다.`);
  res.json(short);
});

router.patch('/shorts/:id/reject', async (req, res) => {
  const { reason } = req.body;
  const short = await prisma.short.update({
    where: { id: req.params.id },
    data: { status: 'REJECTED', rejectionReason: reason || '미입력' },
  });
  await createNotification(short.userId, 'SHORT_REJECTED', '꿀템공유 반려됨', `'${short.title}' 영상이 반려되었습니다. 사유: ${reason}`);
  res.json(short);
});

router.delete('/shorts/:id', async (req, res) => {
  await prisma.short.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ── Notices ───────────────────────────────────────────────────────────────────
const db = prisma as any;
router.get('/notices', async (_req, res) => {
  const notices = await db.notice.findMany({ orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }] });
  res.json(notices);
});
router.post('/notices', upload.single('image'), async (req: AuthRequest, res: Response) => {
  const { title, content, isPinned } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const notice = await db.notice.create({ data: { title, content, imageUrl, isPinned: isPinned === 'true' } });
  res.status(201).json(notice);
});
router.patch('/notices/:id', upload.single('image'), async (req: AuthRequest, res: Response) => {
  const { title, content, isPinned } = req.body;
  const data: any = { title, content, isPinned: isPinned === 'true' };
  if (req.file) data.imageUrl = `/uploads/${req.file.filename}`;
  const notice = await db.notice.update({ where: { id: req.params.id }, data });
  res.json(notice);
});
router.delete('/notices/:id', async (req, res) => {
  await db.notice.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// ── Announcements ─────────────────────────────────────────────────────────────
router.post('/announce', async (req: AuthRequest, res: Response) => {
  const { title, content } = req.body;
  if (!title || !content) { res.status(400).json({ error: '제목과 내용 필요' }); return; }

  const users = await prisma.user.findMany({ select: { id: true } });
  await prisma.message.createMany({
    data: users.map(u => ({ userId: u.id, type: 'ANNOUNCEMENT', title, content })),
  });
  res.json({ sent: users.length });
});

// ── Config ────────────────────────────────────────────────────────────────────
router.get('/config', async (_req, res) => {
  const configs = await prisma.systemConfig.findMany();
  res.json(configs);
});

router.patch('/config/:key', async (req, res) => {
  const config = await prisma.systemConfig.upsert({
    where: { key: req.params.key },
    update: { value: String(req.body.value) },
    create: { key: req.params.key, value: String(req.body.value) },
  });
  res.json(config);
});

export default router;
