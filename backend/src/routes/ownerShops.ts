// 사장님: 내 샵 등록·수정·코스 관리
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';
import { CATEGORIES, cleanList, EVENT_TAGS, FACILITIES, parseList, REGIONS, THERAPISTS, validHHMM, normalizePhone } from '../lib/shopUtil';
import { isOurBlobUrl } from '../lib/storage';

const router = Router();
router.use(authenticate, requireRole('BUSINESS'));

function shopOut(s: any) {
  return {
    ...s,
    categories: parseList(s.categories), facilities: parseList(s.facilities), benefits: parseList(s.benefits),
    eventTags: parseList(s.eventTags), images: parseList(s.images),
  };
}

const str = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);

/** 입력 검사 → Prisma data. 문제가 있으면 문자열(에러 메시지) */
function readBody(b: any): Record<string, unknown> | string {
  const name = str(b.name, 40);
  if (!name) return '샵 이름을 입력해 주세요';
  if (!REGIONS.includes(b.region)) return '지역(시·도)을 골라 주세요';
  const district = str(b.district, 20);
  const area = str(b.area, 20);
  if (!district || !area) return '구·동을 입력해 주세요';
  const address = str(b.address, 120);
  if (!address) return '주소를 입력해 주세요';
  const lat = Number(b.lat), lng = Number(b.lng);
  if (!(lat > 32 && lat < 39 && lng > 124 && lng < 132)) return '지도에서 샵 위치를 찍어 주세요';
  const phone = normalizePhone(b.phone) ?? (/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(str(b.phone, 20)) ? str(b.phone, 20).replace(/\D/g, '') : null);
  if (!phone) return '예약 전화번호를 확인해 주세요';
  const is24h = !!b.is24h;
  if (!is24h && (!validHHMM(b.openTime) || !validHHMM(b.closeTime))) return '영업시간을 확인해 주세요';
  const categories = cleanList(b.categories, CATEGORIES, 8);
  if (!categories.length) return '관리 종류를 하나 이상 골라 주세요';
  const mainType = categories.includes(b.mainType) ? b.mainType : categories[0];
  const images = cleanList(b.images, undefined, 20, 400).filter(u => u.startsWith('/uploads/') || isOurBlobUrl(u, 'image'));
  const pct = Math.max(0, Math.min(20, parseInt(b.appDiscountPct, 10) || 0));
  return {
    name, region: b.region, district, area, address, addressDetail: str(b.addressDetail, 60) || null, lat, lng,
    station: str(b.station, 40) || null, phone, is24h,
    openTime: is24h ? '00:00' : b.openTime, closeTime: is24h ? '00:00' : b.closeTime,
    categories: JSON.stringify(categories), mainType,
    therapist: THERAPISTS.includes(b.therapist) ? b.therapist : '한국',
    customerGender: ['MALE', 'FEMALE', 'ALL'].includes(b.customerGender) ? b.customerGender : 'ALL',
    intro: str(b.intro, 2000), notice: str(b.notice, 1000), rules: str(b.rules, 1000),
    facilities: JSON.stringify(cleanList(b.facilities, FACILITIES)),
    benefits: JSON.stringify(cleanList(b.benefits, undefined, 6, 60)),
    eventTags: JSON.stringify(cleanList(b.eventTags, EVENT_TAGS)),
    images: JSON.stringify(images),
    appDiscountPct: pct,
  };
}

function readCourses(v: unknown) {
  const arr = Array.isArray(v) ? v.slice(0, 30) : [];
  const out = [];
  for (const [i, c] of arr.entries()) {
    const minutes = parseInt(c?.minutes, 10);
    const price = parseInt(c?.price, 10);
    const salePrice = parseInt(c?.salePrice ?? c?.price, 10);
    if (!(minutes >= 10 && minutes <= 600 && price >= 1000 && price <= 5000000 && salePrice >= 1000 && salePrice <= price)) {
      return `코스 ${i + 1}번의 시간·가격을 확인해 주세요 (회원가는 정가 이하)`;
    }
    out.push({ group: str(c?.group, 30), name: str(c?.name, 30) || `${minutes}분`, minutes, price, salePrice, sortOrder: i });
  }
  if (!out.length) return '코스를 하나 이상 넣어 주세요';
  return out;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  const shops = await prisma.shop.findMany({ where: { ownerId: req.user!.id }, include: { courses: { orderBy: { sortOrder: 'asc' } } }, orderBy: { createdAt: 'asc' } });
  const pending = await prisma.reservation.groupBy({ by: ['shopId'], where: { shop: { ownerId: req.user!.id }, status: 'REQUESTED' }, _count: { _all: true } });
  const pendingBy = Object.fromEntries(pending.map(p => [p.shopId, p._count._all]));
  res.json(shops.map(s => ({ ...shopOut(s), pendingCount: pendingBy[s.id] ?? 0 })));
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  const s = await prisma.shop.findUnique({ where: { id: req.params.id }, include: { courses: { orderBy: { sortOrder: 'asc' } } } });
  if (!s || s.ownerId !== req.user!.id) { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  res.json(shopOut(s));
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const data = readBody(req.body ?? {});
  if (typeof data === 'string') { res.status(400).json({ error: data }); return; }
  const courses = readCourses(req.body?.courses);
  if (typeof courses === 'string') { res.status(400).json({ error: courses }); return; }
  const count = await prisma.shop.count({ where: { ownerId: req.user!.id } });
  if (count >= 10) { res.status(400).json({ error: '샵은 10개까지 등록할 수 있어요' }); return; }
  const shop = await prisma.shop.create({ data: { ...(data as any), ownerId: req.user!.id, status: 'PENDING', courses: { create: courses } } });
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
  await Promise.all(admins.map(a => createNotification(a.id, 'SHOP_SUBMITTED', '샵 등록 신청', `${shop.name}(${shop.area}) 승인 대기`)));
  res.status(201).json(shopOut(shop));
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  const s = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!s || s.ownerId !== req.user!.id) { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  const data = readBody(req.body ?? {});
  if (typeof data === 'string') { res.status(400).json({ error: data }); return; }
  const courses = readCourses(req.body?.courses);
  if (typeof courses === 'string') { res.status(400).json({ error: courses }); return; }
  // 반려된 샵은 고치면 다시 심사, 승인된 샵은 그대로 노출
  const status = s.status === 'REJECTED' ? 'PENDING' : s.status;
  const shop = await prisma.$transaction(async tx => {
    // 옛 코스는 숨김 처리 (지난 예약 기록이 코스 id 를 들고 있어서 지우지 않음)
    await tx.shopCourse.updateMany({ where: { shopId: s.id }, data: { isActive: false } });
    await tx.shopCourse.createMany({ data: courses.map(c => ({ ...c, shopId: s.id })) });
    return tx.shop.update({ where: { id: s.id }, data: { ...(data as any), status, rejectReason: status === 'PENDING' ? null : s.rejectReason } });
  });
  res.json(shopOut(shop));
});

// 잠시 숨기기 / 다시 보이기
router.patch('/:id/visibility', async (req: AuthRequest, res: Response) => {
  const s = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!s || s.ownerId !== req.user!.id) { res.status(404).json({ error: '샵을 찾을 수 없어요' }); return; }
  const hide = !!req.body?.hidden;
  const from = hide ? 'APPROVED' : 'HIDDEN';
  const r = await prisma.shop.updateMany({ where: { id: s.id, status: from }, data: { status: hide ? 'HIDDEN' : 'APPROVED' } });
  if (r.count === 0) { res.status(409).json({ error: '승인된 샵만 숨기거나 다시 보일 수 있어요' }); return; }
  res.json({ ok: true });
});

export default router;
