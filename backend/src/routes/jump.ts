import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

const router = Router();

const AVAILABLE_SLOTS = [
  '07:00','07:30','08:00','08:30','09:00','09:30',
  '10:00','10:30','11:00','11:30','12:00','13:00',
  '14:00','15:00','16:00','17:00','18:00','19:00',
  '20:00','21:00','22:00','23:00',
];

// GET /api/jump/slots — available time slots
router.get('/slots', (_req, res) => res.json(AVAILABLE_SLOTS));

// GET /api/jump/:jobId — get jump setting for a job
router.get('/:jobId', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const job = await prisma.jobPost.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.businessProfileId !== profile.id) { res.status(404).json({ error: '공고 없음' }); return; }

  const setting = await prisma.jumpSetting.findUnique({ where: { jobPostId: job.id } });

  const cfg = await prisma.systemConfig.findUnique({ where: { key: 'jump_credit_cost' } });
  const cost = cfg ? parseInt(cfg.value) : 10;

  res.json({ setting, cost, availableSlots: AVAILABLE_SLOTS });
});

// PUT /api/jump/:jobId — create or update jump setting
router.put('/:jobId', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const { isActive, timeSlots, maxPerDay } = req.body;

  const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const job = await prisma.jobPost.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.businessProfileId !== profile.id) { res.status(404).json({ error: '공고 없음' }); return; }
  if (job.status !== 'APPROVED') { res.status(400).json({ error: '승인된 공고만 점프 설정 가능합니다' }); return; }

  const slots: string[] = Array.isArray(timeSlots) ? timeSlots : [];
  if (slots.length > 12) { res.status(400).json({ error: '시간대는 최대 12개까지 선택 가능합니다' }); return; }

  const setting = await prisma.jumpSetting.upsert({
    where: { jobPostId: job.id },
    update: {
      isActive: Boolean(isActive),
      timeSlots: JSON.stringify(slots),
      maxPerDay: Math.min(parseInt(maxPerDay) || 12, 12),
    },
    create: {
      jobPostId: job.id,
      businessProfileId: profile.id,
      isActive: Boolean(isActive),
      timeSlots: JSON.stringify(slots),
      maxPerDay: Math.min(parseInt(maxPerDay) || 12, 12),
    },
  });

  res.json(setting);
});

// POST /api/jump/:jobId/manual — manual one-time jump
router.post('/:jobId/manual', authenticate, requireRole('BUSINESS'), async (req: AuthRequest, res: Response) => {
  const profile = await prisma.businessProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) { res.status(404).json({ error: '사업자 프로필 없음' }); return; }

  const job = await prisma.jobPost.findUnique({ where: { id: req.params.jobId } });
  if (!job || job.businessProfileId !== profile.id) { res.status(404).json({ error: '공고 없음' }); return; }
  if (job.status !== 'APPROVED') { res.status(400).json({ error: '승인된 공고만 점프 가능합니다' }); return; }

  const cfg = await prisma.systemConfig.findUnique({ where: { key: 'jump_credit_cost' } });
  const cost = cfg ? parseInt(cfg.value) : 10;

  const balance = await prisma.creditBalance.findUnique({ where: { userId: req.user!.id } });
  if (!balance || balance.amount < cost) { res.status(402).json({ error: '크레딧이 부족합니다' }); return; }

  const newBalance = balance.amount - cost;
  await prisma.$transaction([
    prisma.creditBalance.update({ where: { userId: req.user!.id }, data: { amount: newBalance } }),
    prisma.creditLog.create({
      data: { userId: req.user!.id, type: 'JUMP', amount: -cost, balanceAfter: newBalance, jobPostId: job.id, note: '수동 점프' },
    }),
    prisma.jobPost.update({ where: { id: job.id }, data: { jumpedAt: new Date() } }),
  ]);

  res.json({ message: '점프 완료', creditCost: cost, newBalance });
});

export default router;
