// 밤의천하 어드민: 한눈 현황 · 회원(등급·기간·권한·정지) · 부장 노출 · 커뮤니티 글·신고 · 예약 · 광고 매출
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';
import { parseList } from '../lib/shopUtil';

const router = Router();
router.use(authenticate, requireRole('ADMIN'));

const TIERS = ['GOLD', 'BLACK', 'SIGNATURE'];
const ROLES = ['USER', 'BUSINESS', 'ADMIN'];
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const dateOrNull = (v: unknown): Date | null | undefined => {
  if (v === null || v === '') return null;
  if (typeof v !== 'string') return undefined;
  const d = new Date(v);
  return isNaN(d.getTime()) ? undefined : d;
};
const kstDay = (d = new Date()) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);

// ── 한눈 현황 ────────────────────────────────────────────────────────────────
router.get('/stats', async (_req, res) => {
  const now = new Date();
  const dayAgo = new Date(now.getTime() - 24 * 3600e3);
  const weekAgo = new Date(now.getTime() - 7 * 24 * 3600e3);
  const today = kstDay();
  const [
    users, usersNew, business, paid, byTier, appsPending, appsWeek, shopsPending, shopsLive, premium,
    managersLive, managersAll, postsDay, reportsOpen, resvToday, resvPending, adsWeek, recentApps, recentUsers,
  ] = await Promise.all([
    prisma.user.count({ where: { role: { not: 'ADMIN' } } }),
    prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.user.count({ where: { role: 'BUSINESS' } }),
    prisma.user.count({ where: { membershipTier: { in: TIERS }, OR: [{ membershipUntil: null }, { membershipUntil: { gt: now } }] } }),
    prisma.user.groupBy({ by: ['membershipTier'], where: { membershipTier: { in: TIERS }, OR: [{ membershipUntil: null }, { membershipUntil: { gt: now } }] }, _count: true }),
    prisma.membershipApplication.count({ where: { status: { in: ['PENDING', 'CONTACTED'] } } }),
    prisma.membershipApplication.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.shop.count({ where: { status: 'PENDING' } }),
    prisma.shop.count({ where: { status: 'APPROVED' } }),
    prisma.shop.count({ where: { status: 'APPROVED', isPremium: true } }),
    prisma.managerProfile.count({ where: { isActive: true, adUntil: { gt: now } } }),
    prisma.managerProfile.count(),
    prisma.communityPost.count({ where: { createdAt: { gte: dayAgo }, isActive: true } }),
    prisma.communityReport.groupBy({ by: ['postId'], where: { post: { isActive: true } } }).then(r => r.length),
    prisma.reservation.count({ where: { date: today } }),
    prisma.reservation.count({ where: { status: 'REQUESTED' } }),
    prisma.adPurchase.aggregate({ where: { createdAt: { gte: weekAgo } }, _sum: { cost: true }, _count: true }),
    prisma.membershipApplication.findMany({ orderBy: { createdAt: 'desc' }, take: 6, select: { id: true, tier: true, name: true, status: true, createdAt: true } }),
    prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 6, select: { id: true, nickname: true, email: true, role: true, membershipTier: true, createdAt: true } }),
  ]);
  res.json({
    users, usersNew, business, paid,
    tiers: Object.fromEntries(byTier.map(t => [t.membershipTier, t._count])),
    appsPending, appsWeek, shopsPending, shopsLive, premium, managersLive, managersAll,
    postsDay, reportsOpen, resvToday, resvPending,
    adsWeek: { sum: adsWeek._sum.cost ?? 0, count: adsWeek._count },
    recentApps, recentUsers,
  });
});

// ── 회원 ─────────────────────────────────────────────────────────────────────
router.get('/users', async (req, res) => {
  const q = str(req.query.q);
  const tier = str(req.query.tier);
  const role = str(req.query.role);
  const now = new Date();
  const where: any = {};
  if (q) where.OR = [
    { nickname: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }, { phone: { contains: q.replace(/\D/g, '') || q } },
  ];
  if (ROLES.includes(role)) where.role = role;
  if (tier === 'PAID') where.AND = [{ membershipTier: { in: TIERS } }, { OR: [{ membershipUntil: null }, { membershipUntil: { gt: now } }] }];
  else if (TIERS.includes(tier)) where.membershipTier = tier;
  else if (tier === 'NONE') where.membershipTier = null;
  if (str(req.query.stopped) === '1') where.isActive = false;
  const rows = await prisma.user.findMany({
    where, orderBy: { createdAt: 'desc' }, take: 300,
    select: {
      id: true, role: true, email: true, nickname: true, phone: true, birthDate: true, adultVerifiedAt: true,
      membershipTier: true, membershipUntil: true, isActive: true, createdAt: true,
      creditBalance: { select: { amount: true } },
      managerProfile: { select: { id: true, name: true } },
      _count: { select: { communityPosts: true, reservations: true, shops: true } },
    },
  });
  res.json(rows.map(u => ({ ...u, kakao: u.email.endsWith('@kakao.manwol'), points: u.creditBalance?.amount ?? 0 })));
});

router.patch('/users/:id', async (req: AuthRequest, res: Response) => {
  const u = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!u) { res.status(404).json({ error: '회원 없음' }); return; }
  const b = req.body ?? {};
  const data: any = {};
  if (b.role !== undefined) {
    if (!ROLES.includes(b.role)) { res.status(400).json({ error: '권한 값 오류' }); return; }
    if (u.id === req.user!.id && b.role !== 'ADMIN') { res.status(400).json({ error: '내 관리자 권한은 여기서 내릴 수 없어요' }); return; }
    data.role = b.role;
  }
  if (b.isActive !== undefined) {
    if (u.id === req.user!.id && b.isActive === false) { res.status(400).json({ error: '내 계정은 정지할 수 없어요' }); return; }
    data.isActive = !!b.isActive;
  }
  if (b.membershipTier !== undefined) {
    if (b.membershipTier !== null && !TIERS.includes(b.membershipTier)) { res.status(400).json({ error: '등급 값 오류' }); return; }
    data.membershipTier = b.membershipTier;
    if (b.membershipTier === null) data.membershipUntil = null;
  }
  if (b.membershipUntil !== undefined && data.membershipTier !== null) {
    const d = dateOrNull(b.membershipUntil);
    if (d === undefined) { res.status(400).json({ error: '날짜 값 오류' }); return; }
    data.membershipUntil = d;
  }
  const out = await prisma.user.update({ where: { id: u.id }, data });
  if (data.membershipTier && data.membershipTier !== u.membershipTier) {
    await createNotification(u.id, 'MEMBERSHIP', '멤버십 등급이 바뀌었어요', `${data.membershipTier} 멤버십 회원이 되셨어요.`).catch(() => {});
  }
  res.json({ ok: true, id: out.id });
});

// ── 부장 ─────────────────────────────────────────────────────────────────────
router.get('/managers', async (req, res) => {
  const q = str(req.query.q);
  const rows = await prisma.managerProfile.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] } : {},
    orderBy: { createdAt: 'desc' }, take: 300,
    include: { user: { select: { email: true, nickname: true, role: true } }, _count: { select: { purchases: true } } },
  });
  res.json(rows.map(m => ({ ...m, areas: parseList(m.areas), shopIds: parseList(m.shopIds) })));
});

router.patch('/managers/:id', async (req, res) => {
  const m = await prisma.managerProfile.findUnique({ where: { id: req.params.id } });
  if (!m) { res.status(404).json({ error: '부장 없음' }); return; }
  const b = req.body ?? {};
  const data: any = {};
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  for (const k of ['adUntil', 'recommendUntil'] as const) {
    if (b[k] === undefined) continue;
    const d = dateOrNull(b[k]);
    if (d === undefined) { res.status(400).json({ error: '날짜 값 오류' }); return; }
    data[k] = d;
  }
  // '+N일' 노출 늘리기 (지금 또는 남은 기간 끝에서부터)
  if (b.addDays !== undefined) {
    const n = Math.min(365, Math.max(1, parseInt(b.addDays, 10) || 0));
    const base = m.adUntil && m.adUntil > new Date() ? m.adUntil : new Date();
    data.adUntil = new Date(base.getTime() + n * 24 * 3600e3);
  }
  await prisma.managerProfile.update({ where: { id: m.id }, data });
  res.json({ ok: true });
});

// ── 커뮤니티 ─────────────────────────────────────────────────────────────────
router.get('/posts', async (req, res) => {
  const board = str(req.query.board);
  const q = str(req.query.q);
  const where: any = {};
  if (board === 'VIP' || board === 'FREE') where.board = board;
  if (q) where.OR = [{ title: { contains: q, mode: 'insensitive' } }, { content: { contains: q, mode: 'insensitive' } }];
  if (str(req.query.reported) === '1') where.reports = { some: {} };
  if (str(req.query.hidden) === '1') where.isActive = false;
  const rows = await prisma.communityPost.findMany({
    where, orderBy: { createdAt: 'desc' }, take: 200,
    select: {
      id: true, board: true, tag: true, title: true, content: true, isNotice: true, isBlurred: true, isActive: true,
      likeCount: true, commentCount: true, viewCount: true, createdAt: true, mediaUrls: true,
      author: { select: { id: true, nickname: true, email: true, role: true, membershipTier: true } },
      reports: { select: { reason: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 },
      _count: { select: { reports: true } },
    },
  });
  res.json(rows.map(p => ({ ...p, content: p.content.slice(0, 300), mediaUrls: parseList(p.mediaUrls).slice(0, 3) })));
});

router.patch('/posts/:id', async (req, res) => {
  const b = req.body ?? {};
  const data: any = {};
  for (const k of ['isActive', 'isNotice', 'isBlurred'] as const) if (typeof b[k] === 'boolean') data[k] = b[k];
  if (b.board === 'VIP' || b.board === 'FREE') data.board = b.board;
  await prisma.communityPost.update({ where: { id: req.params.id }, data });
  if (b.clearReports === true) await prisma.communityReport.deleteMany({ where: { postId: req.params.id } });
  res.json({ ok: true });
});

// ── 예약 ─────────────────────────────────────────────────────────────────────
router.get('/reservations', async (req, res) => {
  const status = str(req.query.status);
  const date = str(req.query.date);
  const where: any = {};
  if (status) where.status = status;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) where.date = date;
  const rows = await prisma.reservation.findMany({
    where, orderBy: { startsAt: 'desc' }, take: 300,
    select: {
      id: true, code: true, date: true, time: true, status: true, totalPrice: true, finalPrice: true, request: true, createdAt: true, phone: true,
      shop: { select: { id: true, name: true, district: true } },
      user: { select: { nickname: true, email: true, membershipTier: true } },
    },
  });
  res.json(rows);
});

// ── 부장 광고 매출 ───────────────────────────────────────────────────────────
router.get('/ads', async (_req, res) => {
  const rows = await prisma.adPurchase.findMany({
    orderBy: { createdAt: 'desc' }, take: 200,
    include: { user: { select: { nickname: true, email: true } }, manager: { select: { name: true } } },
  });
  res.json(rows);
});

export default router;
