import 'dotenv/config';
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import path from 'path';

import authRoutes from './routes/auth';
import jobRoutes from './routes/jobs';
import jobExtraRoutes from './routes/jobExtras';
import visitRoutes from './routes/visits';
import jumpRoutes from './routes/jump';
import creditRoutes from './routes/credits';
import bannerRoutes from './routes/banners';
import notificationRoutes from './routes/notifications';
import messageRoutes from './routes/messages';
import searchRoutes from './routes/search';
import adminRoutes from './routes/admin';
import mapRoutes from './routes/map';
import shortsRoutes from './routes/shorts';
import noticeRoutes from './routes/notices';
import communityRoutes from './routes/community';
import uploadRoutes from './routes/uploads';
import cronRoutes from './routes/cron';
import shopRoutes from './routes/shops';
import membershipRoutes from './routes/membership';
import managerRoutes from './routes/managers';
import reservationRoutes, { reviewRouter } from './routes/reservations';
import ownerShopRoutes from './routes/ownerShops';
import adminShopRoutes from './routes/adminShops';
import { sitemap } from './routes/sitemap';
import olAdminRoutes from './routes/olAdmin';
import { startJumpScheduler } from './lib/cron';
import prisma from './lib/prisma';
import jwt from 'jsonwebtoken';
import { olViewScope } from './lib/oneline';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: '*' }));
app.use(express.json());
// 원라인 마스터 전환으로 들어온 JWT(olvm) = 이 요청에선 포인트 쓰기 막음(lib/oneline ③)
app.use((req, _res, next) => {
  let vm = false;
  const h = req.headers.authorization;
  if (h?.startsWith('Bearer ')) { try { vm = (jwt.verify(h.slice(7), process.env.JWT_SECRET!) as { olvm?: boolean }).olvm === true; } catch { /* 각 길에서 다시 확인 */ } }
  olViewScope(vm, next);
});
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || (process.env.VERCEL ? '/tmp/uploads' : 'uploads')), {
  setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff'),
}));

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobExtraRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/visits', visitRoutes);
app.use('/api/jump', jumpRoutes);
app.use('/api/credits', creditRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/map', mapRoutes);
app.use('/api/shorts', shortsRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/cron', cronRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/membership', membershipRoutes);
app.use('/api/managers', managerRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/shop-reviews', reviewRouter);
app.use('/api/owner/shops', ownerShopRoutes);
app.use('/api/admin/shops', adminShopRoutes);
app.use('/api/admin/ol', olAdminRoutes);

// 위 라우트에서 throw 된 에러(잘못된 입력 등) → 500 한 번 응답하고 끝 (프로세스 안 죽음)
app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.name === 'MulterError') { res.status(400).json({ error: '파일이 너무 크거나 형식이 맞지 않아요' }); return; }
  if (err?.code === 'P2025') { res.status(404).json({ error: '찾을 수 없어요' }); return; }
  if (err?.code === 'P2002') { res.status(409).json({ error: '이미 있어요' }); return; }
  if (err?.code === 'P2003' || err?.code === 'P2023') { res.status(400).json({ error: '잘못된 요청이에요' }); return; }
  console.error('[api error]', err);
  res.status(500).json({ error: '서버 오류가 났어요' });
});

app.get(['/sitemap.xml', '/api/sitemap.xml'], sitemap);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', version: '2.0.0' }));

// Serve frontend in production
if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  const frontendDist = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  startJumpScheduler();
}

(async () => {
  const count = await prisma.communityCategory.count().catch(() => -1);
  if (count === 0) {
    const defaults = [
      { name: '자유게시판', sortOrder: 0 },
      { name: '정보공유', sortOrder: 1 },
      { name: '질문답변', sortOrder: 2 },
      { name: '후기', sortOrder: 3 },
    ];
    for (const c of defaults) await prisma.communityCategory.create({ data: c });
    console.log('Seeded community categories');
  }
})();

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`포켓알바 API v2 running on http://localhost:${PORT}`);
  });
}

export default app;
