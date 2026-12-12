// 업장 12곳 × 3장 = venue-1..36 모두 다른 사진 · 부장 8명 = manager-1..8 모두 다른 사진 (261212 사장 "각기 다 다른 이미지")
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const VENUES = ['제우스', '아우라', '더 블랙', '오페라', '엘리시움', '노블', '스타 라이브', '퍼플 하우스', '몽블랑', '라운지 세븐', '르 메르', '로얄 크라운'];
const MANAGERS = ['김부장', '이부장', '박부장', '최부장', '정부장', '강부장', '윤부장', '한부장'];
async function main() {
  for (const [i, name] of VENUES.entries()) {
    const images = [1, 2, 3].map(k => `/ol/venue-${i * 3 + k}.jpg`);
    const r = await prisma.shop.updateMany({ where: { name, phone: '0200000000' }, data: { images: JSON.stringify(images) } });
    console.log(name, r.count, images.join(' '));
  }
  for (const [i, name] of MANAGERS.entries()) {
    const r = await prisma.managerProfile.updateMany({ where: { name, phone: { startsWith: '0100000' } }, data: { photoUrl: `/ol/manager-${i + 1}.jpg` } });
    console.log(name, r.count);
  }
}
main().finally(() => prisma.$disconnect());
