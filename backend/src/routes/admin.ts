import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { addCredits, adjustCredits, runTx } from '../lib/credits';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';
import { calculateLevel } from '../lib/levels';
import { upload } from '../middleware/upload';
import { uploadedUrl } from '../lib/storage';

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
  const found = await prisma.jobPost.findUnique({ where: { id: req.params.id } });
  if (!found) { res.status(404).json({ error: '공고 없음' }); return; }
  // 게시 기간은 승인한 때부터 셈 (검토가 늦어져도 사장님 기간이 줄지 않게)
  const expiresAt = new Date(Date.now() + found.durationDays * 86400000);
  const r = await prisma.jobPost.updateMany({
    where: { id: found.id, status: 'SUBMITTED' },
    data: { status: 'APPROVED', rejectionReason: null, expiresAt },
  });
  if (r.count === 0) { res.status(409).json({ error: '검토 중인 공고만 승인할 수 있어요' }); return; }
  const job = await prisma.jobPost.findUniqueOrThrow({ where: { id: found.id }, include: { businessProfile: true } });
  await createNotification(job.businessProfile.userId, 'JOB_APPROVED', '공고 승인됨', `'${job.title}' 공고가 승인되었습니다.`);
  res.json(job);
});

router.patch('/jobs/:id/reject', async (req, res) => {
  const { reason } = req.body;
  const found = await prisma.jobPost.findUnique({ where: { id: req.params.id }, include: { businessProfile: true } });
  if (!found) { res.status(404).json({ error: '공고 없음' }); return; }
  // 검토 중일 때만 반려+환불 (두 번 눌러도 한 번만 환불). 제출 때 실제로 낸 만큼만 돌려줌
  const refunded = await runTx(async tx => {
    const r = await tx.jobPost.updateMany({
      where: { id: found.id, status: 'SUBMITTED' },
      data: { status: 'REJECTED', rejectionReason: reason || '미입력' },
    });
    if (r.count === 0) return null;
    const paid = await tx.creditLog.findFirst({
      where: { jobPostId: found.id, type: 'JOB_POST' },
      orderBy: { createdAt: 'desc' },
    });
    const amount = paid ? -paid.amount : 0;
    if (amount > 0) await addCredits(tx, found.businessProfile.userId, amount, { type: 'REFUND', note: '공고 반려 환불', jobPostId: found.id });
    return amount;
  });
  if (refunded === null) { res.status(409).json({ error: '검토 중인 공고만 반려할 수 있어요' }); return; }
  const job = { ...found, status: 'REJECTED', rejectionReason: reason || '미입력' };
  await createNotification(job.businessProfile.userId, 'JOB_REJECTED', '공고 반려됨', `'${job.title}' 공고가 반려되었습니다. 사유: ${reason || '미입력'}${refunded ? ` (${refunded} 크레딧 환불)` : ''}`);
  res.json(job);
});

// ── Banners ───────────────────────────────────────────────────────────────────
// POST /admin/banners — admin creates banner directly (auto-approved, no credit cost)
router.post('/banners', upload.single('image'), async (req: AuthRequest, res: Response) => {
  const { position, linkUrl, title, subtitle } = req.body;
  if (!['TOP', 'SIDE', 'HERO_SLIDE'].includes(position)) { res.status(400).json({ error: '위치는 TOP, SIDE, 또는 HERO_SLIDE' }); return; }
  if (position === 'HERO_SLIDE' && (!title || !subtitle)) { res.status(400).json({ error: '슬라이드 배너는 타이틀과 서브타이틀이 필요합니다' }); return; }
  const imageUrl = await uploadedUrl(req, 'image');
  if (!imageUrl) { res.status(400).json({ error: '이미지를 업로드하세요' }); return; }

  const banner = await prisma.banner.create({
    data: {
      userId: req.user!.id,
      position,
      imageUrl,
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
  // 대기 중인 배너만 승인 (반려·환불된 배너를 다시 승인하면 공짜 게재가 됨)
  const r = await prisma.banner.updateMany({ where: { id: req.params.id, status: 'PENDING' }, data: { status: 'APPROVED' } });
  if (r.count === 0) { res.status(409).json({ error: '대기 중인 배너가 아니에요' }); return; }
  const banner = await prisma.banner.findUniqueOrThrow({ where: { id: req.params.id } });
  await createNotification(banner.userId, 'BANNER_APPROVED', '배너 승인됨', '배너가 승인되어 게재 중입니다.');
  res.json(banner);
});

router.patch('/banners/:id/reject', async (req: AuthRequest, res: Response) => {
  const { reason } = req.body;
  const banner = await prisma.banner.findUnique({ where: { id: req.params.id } });
  if (!banner) { res.status(404).json({ error: '배너 없음' }); return; }

  // 대기 중일 때만 반려+환불 (두 번 눌러도 한 번만 환불)
  const ok = await runTx(async tx => {
    const r = await tx.banner.updateMany({ where: { id: banner.id, status: 'PENDING' }, data: { status: 'REJECTED', rejectionReason: reason } });
    if (r.count === 0) return false;
    await addCredits(tx, banner.userId, banner.creditCost, { type: 'REFUND', note: '배너 반려 환불', bannerId: banner.id });
    return true;
  });
  if (!ok) { res.status(409).json({ error: '대기 중인 배너만 반려할 수 있어요' }); return; }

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
  if (!request) { res.status(404).json({ error: '요청 없음' }); return; }

  // PENDING → APPROVED 를 먼저 원자적으로 바꾼 쪽만 적립 (승인 두 번 눌러도 한 번만)
  const newBalance = await runTx(async tx => {
    const r = await tx.rechargeRequest.updateMany({ where: { id: request.id, status: 'PENDING' }, data: { status: 'APPROVED', adminNote: req.body.note } });
    if (r.count === 0) return null;
    const after = await addCredits(tx, request.userId, request.amount, { type: 'RECHARGE', note: '충전 승인' });
    // 사업자 프로필이 없을 수도 있어서 updateMany (트랜잭션 안에서 에러 나면 전체가 깨짐)
    await tx.businessProfile.updateMany({ where: { userId: request.userId }, data: { totalCharged: { increment: request.amount } } });
    const profile = await tx.businessProfile.findUnique({ where: { userId: request.userId }, select: { totalCharged: true } });
    if (profile) await tx.businessProfile.update({ where: { userId: request.userId }, data: { level: calculateLevel(profile.totalCharged) } });
    return after;
  });
  if (newBalance === null) { res.status(409).json({ error: '이미 처리된 요청이에요' }); return; }

  await createNotification(request.userId, 'RECHARGE_APPROVED', '충전 완료', `${request.amount} 크레딧이 충전되었습니다.`);
  res.json({ message: '승인 완료', newBalance });
});

router.patch('/recharge-requests/:id/reject', async (req, res) => {
  const r = await prisma.rechargeRequest.updateMany({
    where: { id: req.params.id, status: 'PENDING' },
    data: { status: 'REJECTED', adminNote: req.body.note },
  });
  if (r.count === 0) { res.status(409).json({ error: '대기 중인 요청만 반려할 수 있어요' }); return; }
  const request = await prisma.rechargeRequest.findUniqueOrThrow({ where: { id: req.params.id } });
  await createNotification(request.userId, 'RECHARGE_REJECTED', '충전 반려됨', '충전 요청이 반려되었습니다.');
  res.json(request);
});

router.post('/credits/adjust', async (req: AuthRequest, res: Response) => {
  const { userId, amount, note } = req.body;
  if (!userId || amount === undefined) { res.status(400).json({ error: 'userId와 amount 필요' }); return; }

  const delta = Number(amount);
  if (!Number.isInteger(delta)) { res.status(400).json({ error: 'amount 는 정수여야 해요' }); return; }
  const newBalance = await runTx(tx => adjustCredits(tx, userId, delta, note || '관리자 조정'));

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
  const imageUrl = (await uploadedUrl(req, 'image')) ?? null;
  const notice = await db.notice.create({ data: { title, content, imageUrl, isPinned: isPinned === 'true' } });
  res.status(201).json(notice);
});
router.patch('/notices/:id', upload.single('image'), async (req: AuthRequest, res: Response) => {
  const { title, content, isPinned } = req.body;
  const data: any = { title, content, isPinned: isPinned === 'true' };
  const imageUrl = await uploadedUrl(req, 'image');
  if (imageUrl) data.imageUrl = imageUrl;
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
