import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';

export interface AuthRequest extends Request {
  user?: { id: string; role: string };
}

// 토큰 서명만 보면 정지된 회원도 30일간 계속 쓸 수 있어서, 매 요청마다 DB 의 활성·역할을 확인
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  let payload: { id: string; role: string };
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET!) as { id: string; role: string };
  } catch {
    res.status(401).json({ error: 'Invalid token' });
    return;
  }
  try {
    const user = await prisma.user.findUnique({ where: { id: payload.id }, select: { id: true, role: true, isActive: true } });
    if (!user) { res.status(401).json({ error: 'Invalid token' }); return; }
    if (!user.isActive) { res.status(403).json({ error: '계정이 비활성화되었습니다' }); return; }
    req.user = { id: user.id, role: user.role };
    next();
  } catch (e) {
    next(e);
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    next();
  };
}
