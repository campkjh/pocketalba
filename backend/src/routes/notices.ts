import { Router } from 'express';
import prisma from '../lib/prisma';

const router = Router();
const db = prisma as any;

router.get('/', async (_req, res) => {
  const notices = await db.notice.findMany({ orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }] });
  res.json(notices);
});

router.get('/:id', async (req, res) => {
  const notice = await db.notice.findUnique({ where: { id: req.params.id } });
  if (!notice) { res.status(404).json({ error: '없음' }); return; }
  res.json(notice);
});

export default router;
