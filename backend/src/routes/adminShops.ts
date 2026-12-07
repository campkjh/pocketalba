// 관리자: 샵 승인·반려·프리미엄
import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { createNotification } from '../lib/notifications';
import { parseList } from '../lib/shopUtil';

const router = Router();
router.use(authenticate, requireRole('ADMIN'));

router.get('/', async (req, res) => {
  const where: any = {};
  if (typeof req.query.status === 'string' && req.query.status) where.status = req.query.status;
  if (typeof req.query.q === 'string' && req.query.q) where.name = { contains: req.query.q, mode: 'insensitive' };
  const shops = await prisma.shop.findMany({
    where, orderBy: { createdAt: 'desc' }, take: 500,
    include: { owner: { select: { email: true } }, courses: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } }, _count: { select: { reservations: true } } },
  });
  res.json(shops.map(s => ({ ...s, images: parseList(s.images), categories: parseList(s.categories) })));
});

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const s = await prisma.shop.findUnique({ where: { id: req.params.id } });
  if (!s) { res.status(404).json({ error: '샵 없음' }); return; }
  const data: any = {};
  if (typeof req.body?.isPremium === 'boolean') data.isPremium = req.body.isPremium;
  if (req.body?.status) {
    if (!['APPROVED', 'REJECTED', 'HIDDEN'].includes(req.body.status)) { res.status(400).json({ error: '상태 값 오류' }); return; }
    data.status = req.body.status;
    data.rejectReason = req.body.status === 'REJECTED' ? String(req.body.reason ?? '').slice(0, 200) || '기준 미달' : null;
  }
  const shop = await prisma.shop.update({ where: { id: s.id }, data });
  if (data.status && data.status !== s.status) {
    const m: Record<string, [string, string]> = {
      APPROVED: ['샵 승인', `${s.name}이(가) 승인되어 지금부터 노출돼요.`],
      REJECTED: ['샵 반려', `${s.name} 등록이 반려됐어요. 사유: ${data.rejectReason}`],
      HIDDEN: ['샵 숨김', `${s.name}이(가) 관리자에 의해 숨겨졌어요.`],
    };
    await createNotification(s.ownerId, `SHOP_${data.status}`, m[data.status][0], m[data.status][1]);
  }
  res.json(shop);
});

router.post('/:id/jump', async (req, res) => {
  await prisma.shop.update({ where: { id: req.params.id }, data: { jumpedAt: new Date() } });
  res.json({ ok: true });
});

export default router;
