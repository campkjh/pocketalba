import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';

import authRoutes from './routes/auth';
import jobRoutes from './routes/jobs';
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
import { startJumpScheduler } from './lib/cron';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobRoutes);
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

app.get('/api/health', (_req, res) => res.json({ status: 'ok', version: '2.0.0' }));

// Serve frontend in production
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(frontendDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

startJumpScheduler();

app.listen(PORT, () => {
  console.log(`포켓알바 API v2 running on http://localhost:${PORT}`);
});
