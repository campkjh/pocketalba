import { Router, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/messages
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  const messages = await prisma.message.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  const unreadCount = await prisma.message.count({ where: { userId: req.user!.id, isRead: false } });
  res.json({ messages, unreadCount });
});

// PATCH /api/messages/read-all  (must be before /:id/read)
router.patch('/read-all', authenticate, async (req: AuthRequest, res: Response) => {
  await prisma.message.updateMany({
    where: { userId: req.user!.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ ok: true });
});

// PATCH /api/messages/:id/read
router.patch('/:id/read', authenticate, async (req: AuthRequest, res: Response) => {
  await prisma.message.updateMany({
    where: { id: req.params.id, userId: req.user!.id },
    data: { isRead: true },
  });
  res.json({ ok: true });
});

export default router;
