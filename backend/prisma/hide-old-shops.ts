// 옛 시드 업체(/shops/room-*.svg 그림, @pocket.com 주인) 숨김 — ONE LINE 제휴업체만 보이게.
// 되돌리기: npx tsx prisma/hide-old-shops.ts --restore
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const restore = process.argv.includes('--restore');
(async () => {
  const where = { images: { contains: '/shops/room-' }, owner: { email: { endsWith: '@pocket.com' } } };
  const r = await prisma.shop.updateMany({
    where: { ...where, status: restore ? 'HIDDEN' : 'APPROVED' },
    data: { status: restore ? 'APPROVED' : 'HIDDEN' },
  });
  console.log(restore ? '되살림' : '숨김', r.count);
  console.log('보이는 업체', await prisma.shop.count({ where: { status: 'APPROVED' } }));
  await prisma.$disconnect();
})();
