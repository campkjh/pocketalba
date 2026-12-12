// 손님용 샵 API: 홈 묶음·목록(검색/지도)·상세·후기·찜·쿠폰·예약 가능 시간
import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { optionalUserId, pageParams } from '../lib/validate';
import {
  bookableDates, parseHere, parseList, REVIEW_KEYWORDS, shopCard, ShopCardData, slotsFor, isOpenNow,
} from '../lib/shopUtil';

const router = Router();

// 지역을 못 받으면(위치 거부) 강남역 근처를 기준으로
const DEFAULT_HERE = { lat: 37.4979, lng: 127.0276 };

const COURSE_INCLUDE = { courses: { where: { isActive: true }, orderBy: { sortOrder: 'asc' as const } } };

function genderWhere(g: unknown): Prisma.ShopWhereInput {
  if (g === 'MALE' || g === 'FEMALE') return { customerGender: { in: ['ALL', g] } };
  return {};
}

function baseWhere(q: Record<string, unknown>): Prisma.ShopWhereInput {
  const and: Prisma.ShopWhereInput[] = [{ status: 'APPROVED' }, genderWhere(q.gender)];
  if (typeof q.region === 'string' && q.region) and.push({ region: q.region });
  if (typeof q.district === 'string' && q.district) and.push({ district: q.district });
  const kw = typeof q.q === 'string' ? q.q.trim().slice(0, 40) : '';
  if (kw) {
    and.push({
      OR: ['name', 'area', 'district', 'region', 'station', 'address', 'mainType', 'categories'].map(f => ({
        [f]: { contains: kw, mode: 'insensitive' },
      })),
    });
  }
  if (typeof q.ids === 'string' && q.ids) and.push({ id: { in: q.ids.split(',').slice(0, 50) } });
  return { AND: and };
}

function sortCards(cards: ShopCardData[], sort: string, jumped: Map<string, number>) {
  const by = {
    distance: (a: ShopCardData, b: ShopCardData) => (a.distance ?? 9e9) - (b.distance ?? 9e9),
    rating: (a: ShopCardData, b: ShopCardData) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    reviews: (a: ShopCardData, b: ShopCardData) => b.reviewCount - a.reviewCount,
    priceLow: (a: ShopCardData, b: ShopCardData) => (a.salePrice ?? 9e9) - (b.salePrice ?? 9e9),
    priceHigh: (a: ShopCardData, b: ShopCardData) => (b.salePrice ?? 0) - (a.salePrice ?? 0),
    confirm: (a: ShopCardData, b: ShopCardData) => (b.confirmRate ?? -1) - (a.confirmRate ?? -1),
    // 추천순: 프리미엄 → 최근 점프 → 후기·평점 → 거리
    recommend: (a: ShopCardData, b: ShopCardData) =>
      Number(b.isPremium) - Number(a.isPremium) ||
      (jumped.get(b.id) ?? 0) - (jumped.get(a.id) ?? 0) ||
      b.rating * Math.log2(2 + b.reviewCount) - a.rating * Math.log2(2 + a.reviewCount) ||
      (a.distance ?? 9e9) - (b.distance ?? 9e9),
  } as const;
  return cards.sort(by[(sort as keyof typeof by)] ?? by.recommend);
}

async function loadCards(q: Record<string, unknown>) {
  const here = parseHere(q) ?? DEFAULT_HERE;
  const shops = await prisma.shop.findMany({ where: baseWhere(q), include: COURSE_INCLUDE, take: 2000 });
  const jumped = new Map(shops.map(s => [s.id, s.jumpedAt?.getTime() ?? 0]));
  let cards = shops.map(s => shopCard(s, here));
  const cat = typeof q.category === 'string' ? q.category : '';
  if (cat) cards = cards.filter(c => c.categories.includes(cat) || c.mainType === cat);
  const types = typeof q.types === 'string' && q.types ? q.types.split(',').slice(0, 10) : [];
  if (types.length) cards = cards.filter(c => types.includes(c.mainType));
  const th = typeof q.therapist === 'string' ? q.therapist : '';
  if (th) cards = cards.filter(c => c.therapist === th);
  const ev = typeof q.event === 'string' ? q.event : '';
  if (ev) cards = cards.filter(c => c.eventTags.includes(ev));
  if (q.open === '1') cards = cards.filter(c => c.isOpen);
  if (q.app === '1') cards = cards.filter(c => c.appDiscountPct > 0);
  const radius = parseFloat(String(q.radiusKm ?? ''));
  if (Number.isFinite(radius) && radius > 0) cards = cards.filter(c => (c.distance ?? 9e9) <= radius * 1000);
  // 지도 화면: 보이는 범위만
  const [s, w, n, e] = String(q.bounds ?? '').split(',').map(Number);
  if ([s, w, n, e].every(Number.isFinite)) cards = cards.filter(c => c.lat >= s && c.lat <= n && c.lng >= w && c.lng <= e);
  return { cards, jumped, here };
}

// GET /api/shops/home — 홈 화면 묶음
router.get('/home', async (req, res) => {
  const { cards, jumped, here } = await loadCards(req.query as Record<string, unknown>);
  const near = sortCards([...cards], 'distance', jumped);
  const nearest = near[0];
  const within3km = cards.filter(c => (c.distance ?? 9e9) <= 3000).length;
  res.json({
    here,
    areaLabel: nearest ? `${nearest.district} ${nearest.area}` : null,
    nearCount: within3km,
    premium: sortCards(cards.filter(c => c.isPremium), 'distance', jumped).slice(0, 20),
    recommend: sortCards([...cards], 'recommend', jumped).slice(0, 20),
    near: near.slice(0, 30),
    confirmed: sortCards(cards.filter(c => c.confirmRate != null && c.confirmRate >= 70), 'distance', jumped).slice(0, 20),
    hot: [...cards].filter(c => (c.distance ?? 9e9) <= 10000).sort((a, b) => b.viewCount + b.reviewCount * 20 - (a.viewCount + a.reviewCount * 20)).slice(0, 20),
    events: sortCards(cards.filter(c => c.eventTags.length > 0), 'distance', jumped).slice(0, 30),
  });
});

// GET /api/shops/regions — 지역별 샵 수
router.get('/regions', async (req, res) => {
  const rows = await prisma.shop.groupBy({
    by: ['region', 'district'],
    where: { status: 'APPROVED', ...genderWhere(req.query.gender) },
    _count: { _all: true },
  });
  res.json(rows.map(r => ({ region: r.region, district: r.district, count: r._count._all })));
});

// GET /api/shops — 검색·지도·목록
router.get('/', async (req, res) => {
  const { page, limit, skip } = pageParams(req.query.page, req.query.limit, 300);
  const { cards, jumped } = await loadCards(req.query as Record<string, unknown>);
  const sorted = sortCards(cards, String(req.query.sort ?? 'recommend'), jumped);
  res.json({ total: sorted.length, page, limit, shops: sorted.slice(skip, skip + limit) });
});

// GET /api/shops/my/favorites
router.get('/my/favorites', authenticate, async (req: AuthRequest, res: Response) => {
  const here = parseHere(req.query as Record<string, unknown>);
  const favs = await prisma.shopFavorite.findMany({
    where: { userId: req.user!.id, shop: { status: 'APPROVED' } },
    include: { shop: { include: COURSE_INCLUDE } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(favs.map(f => shopCard(f.shop, here)));
});

// GET /api/shops/my/coupons
router.get('/my/coupons', authenticate, async (req: AuthRequest, res: Response) => {
  const list = await prisma.shopCoupon.findMany({
    where: { userId: req.user!.id },
    include: { shop: { select: { id: true, name: true, area: true, status: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(list);
});

// GET /api/shops/:id — 상세
router.get('/:id', async (req, res) => {
  const here = parseHere(req.query as Record<string, unknown>);
  const shop = await prisma.shop.findUnique({ where: { id: req.params.id }, include: COURSE_INCLUDE });
  const userId = optionalUserId(req);
  if (!shop) { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  // 승인 전 샵은 주인·관리자만
  if (shop.status !== 'APPROVED') {
    const me = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { role: true } }) : null;
    if (!(userId === shop.ownerId || me?.role === 'ADMIN')) { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  }
  prisma.shop.update({ where: { id: shop.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});

  const [reviews, allKw, fav, coupon, nearbyRaw] = await Promise.all([
    prisma.shopReview.findMany({
      where: { shopId: shop.id, isHidden: false },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { user: { select: { nickname: true, email: true, membershipTier: true } } },
    }),
    prisma.shopReview.findMany({ where: { shopId: shop.id, isHidden: false }, select: { keywords: true, scoreService: true, scoreCondition: true, scoreSatisfy: true } }),
    userId ? prisma.shopFavorite.findUnique({ where: { userId_shopId: { userId, shopId: shop.id } } }) : null,
    userId ? prisma.shopCoupon.findUnique({ where: { userId_shopId: { userId, shopId: shop.id } } }) : null,
    prisma.shop.findMany({
      where: { status: 'APPROVED', id: { not: shop.id }, lat: { gte: shop.lat - 0.05, lte: shop.lat + 0.05 }, lng: { gte: shop.lng - 0.06, lte: shop.lng + 0.06 } },
      include: COURSE_INCLUDE,
      take: 60,
    }),
  ]);

  const kwCount: Record<string, number> = {};
  for (const r of allKw) for (const k of parseList(r.keywords)) kwCount[k] = (kwCount[k] ?? 0) + 1;

  const avg = (k: 'scoreService' | 'scoreCondition' | 'scoreSatisfy') => {
    const v = allKw.map(r => r[k]).filter((x): x is number => typeof x === 'number');
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
  };
  const subScores = { service: avg('scoreService'), condition: avg('scoreCondition'), satisfy: avg('scoreSatisfy') };
  const managerCount = await prisma.managerProfile.count({ where: { isActive: true, adUntil: { gt: new Date() }, shopIds: { contains: shop.id } } });
  const ref = here ?? { lat: shop.lat, lng: shop.lng };
  const nearby = nearbyRaw.map(s => shopCard(s, ref)).sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0)).slice(0, 6);

  res.json({
    ...shopCard(shop, here),
    images: parseList(shop.images),
    address: shop.address,
    addressDetail: shop.addressDetail,
    phone: shop.phone,
    intro: shop.intro,
    notice: shop.notice,
    rules: shop.rules,
    facilities: parseList(shop.facilities),
    benefits: parseList(shop.benefits),
    customerGender: shop.customerGender,
    status: shop.status,
    courses: shop.courses.map(c => ({ id: c.id, group: c.group, name: c.name, minutes: c.minutes, price: c.price, salePrice: c.salePrice })),
    reviews: reviews.map(r => reviewOut(r)),
    keywordStats: Object.entries(kwCount).sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ keyword: k, count: n })),
    reviewersCount: allKw.length,
    subScores,
    managerCount,
    nearby,
    isFavorite: !!fav,
    coupon: coupon ? { pct: coupon.pct, used: !!coupon.usedAt } : null,
    isOpen: isOpenNow(shop),
  });
});

type ReviewRow = {
  id: string; rating: number; content: string; keywords: string; createdAt: Date; userId: string;
  scoreService?: number | null; scoreCondition?: number | null; scoreSatisfy?: number | null;
  user?: { nickname: string | null; email: string; membershipTier?: string | null } | null;
};
export function reviewOut(r: ReviewRow) {
  // 이메일은 절대 안 보냄. 닉네임 없으면 가린 이름
  const name = r.user?.nickname || `회원${r.userId.replace(/-/g, '').slice(0, 4)}`;
  return {
    id: r.id, rating: r.rating, content: r.content, keywords: parseList(r.keywords), createdAt: r.createdAt, userId: r.userId, name,
    scores: { service: r.scoreService ?? null, condition: r.scoreCondition ?? null, satisfy: r.scoreSatisfy ?? null },
    tier: r.user?.membershipTier ?? null,
  };
}

// GET /api/shops/:id/reviews?page
router.get('/:id/reviews', async (req, res) => {
  const { page, limit, skip } = pageParams(req.query.page, req.query.limit, 30);
  const where = { shopId: req.params.id, isHidden: false };
  const [total, rows] = await Promise.all([
    prisma.shopReview.count({ where }),
    prisma.shopReview.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: { user: { select: { nickname: true, email: true, membershipTier: true } } } }),
  ]);
  res.json({ total, page, limit, reviews: rows.map(reviewOut) });
});

// POST /api/shops/:id/vip-review — 부장 통해 방문한 회원 후기(성인 확인 회원, 같은 업장 30일에 1번)
router.post('/:id/vip-review', authenticate, async (req: AuthRequest, res: Response) => {
  const me = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { adultVerifiedAt: true, role: true } });
  if (!me?.adultVerifiedAt && me?.role !== 'ADMIN') { res.status(403).json({ error: '성인 인증 후 쓸 수 있어요' }); return; }
  const shop = await prisma.shop.findUnique({ where: { id: req.params.id }, select: { id: true, status: true, ownerId: true } });
  if (!shop || shop.status !== 'APPROVED') { res.status(404).json({ error: '업장을 찾을 수 없어요' }); return; }
  if (shop.ownerId === req.user!.id) { res.status(400).json({ error: '내 업장에는 후기를 쓸 수 없어요' }); return; }
  const recent = await prisma.shopReview.findFirst({ where: { shopId: shop.id, userId: req.user!.id, createdAt: { gte: new Date(Date.now() - 30 * 864e5) } } });
  if (recent) { res.status(409).json({ error: '이 업장 후기는 30일에 한 번 쓸 수 있어요' }); return; }
  const sub = (v: unknown) => { const n = parseInt(String(v), 10); return n >= 1 && n <= 5 ? n : null; };
  const sv = sub(req.body?.scoreService), cd = sub(req.body?.scoreCondition), st = sub(req.body?.scoreSatisfy);
  if (!sv || !cd || !st) { res.status(400).json({ error: '세 항목 별점을 모두 골라 주세요' }); return; }
  const content = String(req.body?.content ?? '').trim();
  if (content.length < 10 || content.length > 1000) { res.status(400).json({ error: '후기는 10자 이상 1000자 이하로 써 주세요' }); return; }
  const stars = Math.round((sv + cd + st) / 3);
  const rv = await prisma.$transaction(async tx => {
    const r = await tx.shopReview.create({
      data: { shopId: shop.id, userId: req.user!.id, rating: stars * 2, content, scoreService: sv, scoreCondition: cd, scoreSatisfy: st },
      include: { user: { select: { nickname: true, email: true, membershipTier: true } } },
    });
    await tx.shop.update({ where: { id: shop.id }, data: { ratingSum: { increment: stars * 2 }, reviewCount: { increment: 1 } } });
    return r;
  });
  res.status(201).json(reviewOut(rv));
});

// GET /api/shops/:id/slots — 오늘·내일 예약 가능 시각
router.get('/:id/slots', async (req, res) => {
  const shop = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!shop || shop.status !== 'APPROVED') { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  const days = bookableDates()
    .map(date => ({ date, slots: slotsFor(shop, date) }))
    .filter(d => d.slots.length > 0)
    .slice(0, 2);
  res.json({ days, keywords: REVIEW_KEYWORDS });
});

// POST /api/shops/:id/favorite — 찜 토글
router.post('/:id/favorite', authenticate, async (req: AuthRequest, res: Response) => {
  const key = { userId_shopId: { userId: req.user!.id, shopId: req.params.id } };
  const had = await prisma.shopFavorite.findUnique({ where: key });
  if (had) await prisma.shopFavorite.delete({ where: key });
  else {
    const shop = await prisma.shop.findUnique({ where: { id: req.params.id }, select: { status: true } });
    if (!shop || shop.status !== 'APPROVED') { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
    await prisma.shopFavorite.create({ data: { userId: req.user!.id, shopId: req.params.id } });
  }
  res.json({ isFavorite: !had });
});

// POST /api/shops/:id/coupon — 앱 할인 쿠폰 받기 (샵당 1장)
router.post('/:id/coupon', authenticate, async (req: AuthRequest, res: Response) => {
  const shop = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!shop || shop.status !== 'APPROVED') { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  if (shop.appDiscountPct <= 0) { res.status(400).json({ error: '이 샵은 쿠폰이 없어요' }); return; }
  const c = await prisma.shopCoupon.upsert({
    where: { userId_shopId: { userId: req.user!.id, shopId: shop.id } },
    update: {},
    create: { userId: req.user!.id, shopId: shop.id, pct: shop.appDiscountPct },
  });
  res.json({ pct: c.pct, used: !!c.usedAt });
});

export default router;
