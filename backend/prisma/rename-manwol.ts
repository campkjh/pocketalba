// 서비스 이름 원라인 → 만월연회(261212): DB에 저장된 견본 문구 바꾸기(업장 소개·부장 소개·커뮤니티 글·후기·제휴팀 닉네임)
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const R = (s: string) => s.replace(/원라인/g, '만월연회');
(async () => {
  let n = 0;
  for (const s of await prisma.shop.findMany({ where: { OR: [{ intro: { contains: '원라인' } }, { notice: { contains: '원라인' } }, { rules: { contains: '원라인' } }, { benefits: { contains: '원라인' } }] }, select: { id: true, intro: true, notice: true, rules: true, benefits: true } })) {
    await prisma.shop.update({ where: { id: s.id }, data: { intro: R(s.intro ?? ''), notice: R(s.notice ?? ''), rules: R(s.rules ?? ''), benefits: R(s.benefits ?? '') } }); n++;
  }
  for (const m of await prisma.managerProfile.findMany({ where: { OR: [{ intro: { contains: '원라인' } }, { headline: { contains: '원라인' } }] }, select: { id: true, intro: true, headline: true } })) {
    await prisma.managerProfile.update({ where: { id: m.id }, data: { intro: R(m.intro ?? ''), headline: R(m.headline ?? '') } }); n++;
  }
  for (const p of await prisma.communityPost.findMany({ where: { OR: [{ title: { contains: '원라인' } }, { content: { contains: '원라인' } }] }, select: { id: true, title: true, content: true } })) {
    await prisma.communityPost.update({ where: { id: p.id }, data: { title: R(p.title), content: R(p.content) } }); n++;
  }
  for (const r of await prisma.shopReview.findMany({ where: { content: { contains: '원라인' } }, select: { id: true, content: true } })) {
    await prisma.shopReview.update({ where: { id: r.id }, data: { content: R(r.content) } }); n++;
  }
  for (const u of await prisma.user.findMany({ where: { nickname: { contains: '원라인' } }, select: { id: true, nickname: true } })) {
    await prisma.user.update({ where: { id: u.id }, data: { nickname: R(u.nickname ?? '') } }); n++;
  }
  console.log('바꾼 줄', n);
  await prisma.$disconnect();
})();
