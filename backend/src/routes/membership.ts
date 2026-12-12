// 프라이빗 멤버십: 상품 안내·신청(체험 포함)·관리자 처리
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { optionalUserId } from '../lib/validate';
import { createNotification } from '../lib/notifications';

const router = Router();

export const TIERS = [
  {
    key: 'GOLD', name: 'GOLD MEMBERSHIP', monthly: 5_000_000, yearly: 60_000_000,
    perks: ['제휴업장 예약 대행', 'VIP 의전 서비스', '월 500만 원 디파짓 제공', '제휴업장 이용대금 차감', '법인 이용내역 및 증빙 관리'],
  },
  {
    key: 'BLACK', name: 'BLACK MEMBERSHIP', monthly: 10_000_000, yearly: 120_000_000,
    perks: ['GOLD 혜택 전체 포함', '제휴업장 최우선 예약', '전담 컨시어지 배정', '프리미엄 의전 서비스', '월 1,000만 원 디파짓 제공', '주요 고객·임직원 대리 예약', '프라이빗 행사 예약 지원'],
  },
  {
    key: 'SIGNATURE', name: 'BLACK SIGNATURE', monthly: 35_000_000, yearly: 420_000_000, invitationOnly: true,
    perks: ['연간 1억 2,000만 원 제휴업장 디파짓', 'PACIFIC LINKS 골프·리조트', 'THE YACHT 프라이빗 요트', 'MOZAIQ 프라이빗 별장', '전담 컨시어지 및 VIP 의전', '법인 통합 이용내역 관리'],
  },
];
const KEYS = ['GOLD', 'BLACK', 'SIGNATURE', 'TRIAL'];

router.get('/tiers', (_req, res) => res.json(TIERS));

// 신청 (로그인 안 해도 됨: 이름·연락처로 상담 연결)
router.post('/apply', async (req, res) => {
  const { tier, name, phone, company, memo } = req.body ?? {};
  const tel = typeof phone === 'string' ? phone.replace(/\D/g, '') : '';
  if (!KEYS.includes(tier)) { res.status(400).json({ error: '상품을 골라 주세요' }); return; }
  if (typeof name !== 'string' || !name.trim()) { res.status(400).json({ error: '성함을 적어 주세요' }); return; }
  if (!/^0\d{8,10}$/.test(tel)) { res.status(400).json({ error: '연락처를 확인해 주세요' }); return; }
  const userId = optionalUserId(req);
  // 같은 번호로 하루 3번까지
  const since = new Date(Date.now() - 24 * 3600e3);
  if ((await prisma.membershipApplication.count({ where: { phone: tel, createdAt: { gte: since } } })) >= 3) {
    res.status(429).json({ error: '이미 신청이 접수됐어요. 곧 연락드릴게요' }); return;
  }
  const app = await prisma.membershipApplication.create({
    data: {
      userId, tier, name: name.trim().slice(0, 20), phone: tel,
      company: typeof company === 'string' ? company.trim().slice(0, 40) || null : null,
      memo: typeof memo === 'string' ? memo.trim().slice(0, 500) || null : null,
    },
  });
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
  await Promise.all(admins.map(a => createNotification(a.id, 'MEMBERSHIP_APPLY', '멤버십 신청', `${app.name} · ${tier}`).catch(() => {})));
  res.status(201).json({ id: app.id });
});

router.get('/mine', authenticate, async (req: AuthRequest, res: Response) => {
  const [user, apps] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.user!.id }, select: { membershipTier: true, membershipUntil: true } }),
    prisma.membershipApplication.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
  ]);
  res.json({ tier: user?.membershipTier ?? null, until: user?.membershipUntil ?? null, applications: apps });
});

// ── 관리자 ──
router.get('/admin', authenticate, requireRole('ADMIN'), async (req, res) => {
  const status = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
  const rows = await prisma.membershipApplication.findMany({
    where: status ? { status } : {}, orderBy: { createdAt: 'desc' }, take: 200,
    include: { user: { select: { id: true, nickname: true, email: true, membershipTier: true } } },
  });
  res.json(rows);
});

router.patch('/admin/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { status, adminNote, months } = req.body ?? {};
  if (!['PENDING', 'CONTACTED', 'APPROVED', 'REJECTED'].includes(status)) { res.status(400).json({ error: '상태 값 오류' }); return; }
  const app = await prisma.membershipApplication.findUnique({ where: { id: req.params.id } });
  if (!app) { res.status(404).json({ error: '없음' }); return; }
  await prisma.membershipApplication.update({ where: { id: app.id }, data: { status, adminNote: typeof adminNote === 'string' ? adminNote.slice(0, 500) : undefined } });
  if (status === 'APPROVED' && app.userId && app.tier !== 'TRIAL') {
    const m = Math.min(24, Math.max(1, parseInt(months, 10) || 12));
    const until = new Date(Date.now() + m * 30 * 24 * 3600e3);
    await prisma.user.update({ where: { id: app.userId }, data: { membershipTier: app.tier, membershipUntil: until } });
    await createNotification(app.userId, 'MEMBERSHIP', '멤버십이 시작됐어요', `${app.tier} 멤버십 회원이 되셨어요.`).catch(() => {});
  }
  res.json({ ok: true });
});

export default router;
