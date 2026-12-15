// 검색엔진용 sitemap.xml (공개 화면 + 승인된 제휴업장 + 노출 중인 부장)
import { Request, Response } from 'express';
import prisma from '../lib/prisma';

const BASE = 'https://pocketalba.vercel.app';
const day = (d: Date) => d.toISOString().slice(0, 10);

export async function sitemap(_req: Request, res: Response) {
  const now = new Date();
  const [shops, managers] = await Promise.all([
    prisma.shop.findMany({ where: { status: 'APPROVED' }, select: { id: true, updatedAt: true }, take: 5000 }),
    prisma.managerProfile.findMany({ where: { isActive: true, adUntil: { gt: now } }, select: { id: true, updatedAt: true }, take: 5000 }),
  ]);
  const urls: [string, string, string][] = [
    ['/welcome', day(now), '1.0'],
    ['/partners', day(now), '0.9'],
    ['/managers', day(now), '0.8'],
    ['/community', day(now), '0.7'],
    ['/vip/apply/GOLD', day(now), '0.6'],
    ['/vip/apply/BLACK', day(now), '0.6'],
    ...shops.map(s => [`/partners/${s.id}`, day(s.updatedAt), '0.7'] as [string, string, string]),
    ...managers.map(m => [`/managers/${m.id}`, day(m.updatedAt), '0.5'] as [string, string, string]),
  ];
  const body = urls.map(([p, d, pr]) => `<url><loc>${BASE}${p}</loc><lastmod>${d}</lastmod><priority>${pr}</priority></url>`).join('');
  res.set('Content-Type', 'application/xml; charset=utf-8').set('Cache-Control', 'public, max-age=3600');
  res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
}
