// Vercel Cron 이 1분마다 부름 (vercel.json crons). CRON_SECRET 으로만 열림
import { Router } from 'express';
import { runSchedulerTick } from '../lib/cron';

const router = Router();

router.get('/tick', async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) { res.status(401).json({ error: 'Unauthorized' }); return; }
  const t = Date.now();
  await runSchedulerTick();
  res.json({ ok: true, ms: Date.now() - t });
});

export default router;
