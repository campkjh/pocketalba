// 부장(매니저) 광고: 목록·상세·문의 / 내 공고 등록 / 알(광고 상품) 구매
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { spendCredits, InsufficientCreditsError, runTx } from '../lib/credits';
import { isOurBlobUrl } from '../lib/storage';
import { parseList } from '../lib/shopUtil';

const router = Router();

// 알 = 광고 상품. 가격은 포인트(P)
export const AD_ITEMS = [
  { key: 'AD_7', label: '부장 노출 7일', days: 7, cost: 70_000, kind: 'AD' },
  { key: 'AD_30', label: '부장 노출 30일', days: 30, cost: 250_000, kind: 'AD', badge: '인기' },
  { key: 'REC_7', label: '추천 부장 7일', days: 7, cost: 150_000, kind: 'REC' },
  { key: 'REC_30', label: '추천 부장 30일', days: 30, cost: 500_000, kind: 'REC', badge: '최대 노출' },
];

type M = Awaited<ReturnType<typeof prisma.managerProfile.findFirst>> & {};
function out(m: NonNullable<M>, shops: Map<string, { id: string; name: string; area: string }>, withContact = false) {
  const now = Date.now();
  const shopIds = parseList(m.shopIds);
  return {
    id: m.id, name: m.name, photoUrl: m.photoUrl, headline: m.headline, intro: m.intro,
    areas: parseList(m.areas), status: m.status,
    shops: shopIds.map(id => shops.get(id)).filter(Boolean),
    isRecommended: !!m.recommendUntil && m.recommendUntil.getTime() > now,
    isLive: m.status === 'AVAILABLE',
    inquiryCount: m.inquiryCount, viewCount: m.viewCount,
    ...(withContact ? { phone: m.phone, kakaoId: m.kakaoId } : {}),
  };
}
async function shopMap(ids: string[]) {
  const rows = ids.length ? await prisma.shop.findMany({ where: { id: { in: [...new Set(ids)] } }, select: { id: true, name: true, area: true } }) : [];
  return new Map(rows.map(r => [r.id, r]));
}

// GET /api/managers?tab=all|recommend|live&shopId=&area=
router.get('/', async (req, res) => {
  const now = new Date();
  const rows = await prisma.managerProfile.findMany({
    where: { isActive: true, adUntil: { gt: now } },
    orderBy: [{ recommendUntil: { sort: 'desc', nulls: 'last' } }, { updatedAt: 'desc' }],
    take: 200,
  });
  let list = rows;
  const shopId = typeof req.query.shopId === 'string' ? req.query.shopId : '';
  if (shopId) list = list.filter(m => parseList(m.shopIds).includes(shopId));
  const area = typeof req.query.area === 'string' ? req.query.area : '';
  if (area) list = list.filter(m => parseList(m.areas).some(a => a.includes(area)));
  if (req.query.tab === 'recommend') list = list.filter(m => m.recommendUntil && m.recommendUntil > now);
  if (req.query.tab === 'live') list = list.filter(m => m.status === 'AVAILABLE');
  // 해당 업장 부장이 없으면 전체에서 (상담 가능 먼저)
  let fallback = false;
  if (shopId && list.length === 0) { list = rows; fallback = true; }
  list = [...list].sort((a, b) => Number(b.status === 'AVAILABLE') - Number(a.status === 'AVAILABLE'));
  const shops = await shopMap(list.flatMap(m => parseList(m.shopIds)));
  res.json({ fallback, managers: list.map(m => out(m, shops)) });
});

// ── 내 공고 (사업자) ──
router.get('/me', authenticate, requireRole('BUSINESS', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const m = await prisma.managerProfile.findUnique({ where: { userId: req.user!.id } });
  if (!m) { res.json(null); return; }
  const shops = await shopMap(parseList(m.shopIds));
  res.json({ ...out(m, shops, true), adUntil: m.adUntil, recommendUntil: m.recommendUntil, shopIds: parseList(m.shopIds), isActive: m.isActive });
});

router.put('/me', authenticate, requireRole('BUSINESS', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const b = req.body ?? {};
  const name = typeof b.name === 'string' ? b.name.trim().slice(0, 12) : '';
  const tel = typeof b.phone === 'string' ? b.phone.replace(/\D/g, '') : '';
  if (!name) { res.status(400).json({ error: '이름(예: 김부장)을 적어 주세요' }); return; }
  if (!/^0\d{8,10}$/.test(tel)) { res.status(400).json({ error: '연락처를 확인해 주세요' }); return; }
  const photoUrl = b.photoUrl == null || b.photoUrl === '' ? null : (isOurBlobUrl(b.photoUrl, 'image') || /^\/uploads\/[\w.-]+$/.test(b.photoUrl) ? b.photoUrl : undefined);
  if (photoUrl === undefined) { res.status(400).json({ error: '사진을 다시 올려 주세요' }); return; }
  const areas = (Array.isArray(b.areas) ? b.areas : []).filter((x: unknown) => typeof x === 'string' && x.trim()).map((x: string) => x.trim().slice(0, 10)).slice(0, 5);
  const wantShops = (Array.isArray(b.shopIds) ? b.shopIds : []).filter((x: unknown) => typeof x === 'string').slice(0, 10);
  const okShops = wantShops.length ? (await prisma.shop.findMany({ where: { id: { in: wantShops }, status: 'APPROVED' }, select: { id: true } })).map(s => s.id) : [];
  const status = ['AVAILABLE', 'BUSY', 'OFF'].includes(b.status) ? b.status : 'AVAILABLE';
  const data = {
    name, phone: tel, photoUrl,
    kakaoId: typeof b.kakaoId === 'string' ? b.kakaoId.trim().slice(0, 30) || null : null,
    headline: typeof b.headline === 'string' ? b.headline.trim().slice(0, 60) : '',
    intro: typeof b.intro === 'string' ? b.intro.trim().slice(0, 1000) : '',
    areas: JSON.stringify(areas), shopIds: JSON.stringify(okShops), status,
    isActive: b.isActive !== false,
  };
  const m = await prisma.managerProfile.upsert({ where: { userId: req.user!.id }, update: data, create: { userId: req.user!.id, ...data } });
  res.json({ id: m.id });
});

router.patch('/me/status', authenticate, requireRole('BUSINESS', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const status = req.body?.status;
  if (!['AVAILABLE', 'BUSY', 'OFF'].includes(status)) { res.status(400).json({ error: '상태 값 오류' }); return; }
  const r = await prisma.managerProfile.updateMany({ where: { userId: req.user!.id }, data: { status } });
  if (r.count === 0) { res.status(404).json({ error: '먼저 공고를 등록해 주세요' }); return; }
  res.json({ ok: true });
});

// ── 알 구매 ──
router.get('/ad-items', (_req, res) => res.json(AD_ITEMS));

router.post('/me/buy', authenticate, requireRole('BUSINESS', 'ADMIN'), async (req: AuthRequest, res: Response) => {
  const item = AD_ITEMS.find(i => i.key === req.body?.item);
  if (!item) { res.status(400).json({ error: '상품을 골라 주세요' }); return; }
  const m = await prisma.managerProfile.findUnique({ where: { userId: req.user!.id } });
  if (!m) { res.status(400).json({ error: '먼저 공고를 등록해 주세요', code: 'NO_PROFILE' }); return; }
  try {
    const result = await runTx(async tx => {
      const balance = await spendCredits(tx, req.user!.id, item.cost, { type: 'AD_BUY', note: item.label });
      const cur = await tx.managerProfile.findUniqueOrThrow({ where: { id: m.id } });
      const now = Date.now();
      const field = item.kind === 'REC' ? 'recommendUntil' : 'adUntil';
      const base = Math.max(now, (cur[field] as Date | null)?.getTime() ?? 0);
      const endsAt = new Date(base + item.days * 24 * 3600e3);
      // 추천을 사면 노출도 같이 늘림
      const adUntil = item.kind === 'REC' ? new Date(Math.max(endsAt.getTime(), cur.adUntil?.getTime() ?? 0)) : endsAt;
      await tx.managerProfile.update({ where: { id: m.id }, data: item.kind === 'REC' ? { recommendUntil: endsAt, adUntil } : { adUntil } });
      await tx.adPurchase.create({ data: { userId: req.user!.id, managerId: m.id, item: item.key, label: item.label, cost: item.cost, startsAt: new Date(base), endsAt } });
      return { balance, endsAt };
    });
    res.json(result);
  } catch (e) {
    if (e instanceof InsufficientCreditsError && e.viewOnly) { res.status(403).json({ error: e.message, code: 'VIEW_ONLY' }); return; }
    if (e instanceof InsufficientCreditsError) { res.status(400).json({ error: '포인트가 부족해요', code: 'NO_POINT' }); return; }
    throw e;
  }
});

router.get('/me/purchases', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await prisma.adPurchase.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 100 }));
});

// GET /api/managers/:id — 상세(연락처는 문의 때만)
router.get('/:id', async (req, res) => {
  const m = await prisma.managerProfile.findUnique({ where: { id: req.params.id } });
  if (!m || !m.isActive || !m.adUntil || m.adUntil < new Date()) { res.status(404).json({ error: '부장 정보를 찾을 수 없어요' }); return; }
  prisma.managerProfile.update({ where: { id: m.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});
  const shops = await shopMap(parseList(m.shopIds));
  res.json(out(m, shops));
});

// POST /api/managers/:id/inquiry — 문의하기: 연락처 공개 + 문의 수
router.post('/:id/inquiry', async (req, res) => {
  const m = await prisma.managerProfile.findUnique({ where: { id: req.params.id } });
  if (!m || !m.isActive || !m.adUntil || m.adUntil < new Date()) { res.status(404).json({ error: '부장 정보를 찾을 수 없어요' }); return; }
  await prisma.managerProfile.update({ where: { id: m.id }, data: { inquiryCount: { increment: 1 } } });
  res.json({ phone: m.phone, kakaoId: m.kakaoId, name: m.name });
});

export default router;
