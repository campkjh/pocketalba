// 오늘 방문자 수 (KST 날짜 기준). 프론트가 세션당 1번 POST.
import { Router } from 'express';
import prisma from '../lib/prisma';

const router = Router();

function todayKST(): string {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

router.get('/', async (_req, res) => {
  const row = await prisma.dailyVisit.findUnique({ where: { date: todayKST() } });
  res.json({ today: row?.count ?? 0 });
});

router.post('/', async (_req, res) => {
  const date = todayKST();
  const row = await prisma.dailyVisit.upsert({
    where: { date },
    update: { count: { increment: 1 } },
    create: { date, count: 1 },
  });
  res.json({ today: row.count });
});

export default router;
