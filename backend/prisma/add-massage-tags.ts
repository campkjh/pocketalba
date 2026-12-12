// 261212: 업장 태그 늘리기(24시간·픽업/대리운전 지원 등) + 마사지(스파) 제휴업장 3곳 추가 — 여러 번 돌려도 안전
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const J = (v: unknown) => JSON.stringify(v);
(async () => {
  const owner = await prisma.user.findUnique({ where: { email: 'ol-partner@seed.oneline' } });
  if (!owner) throw new Error('제휴팀 계정 없음');
  // 1) 태그
  const extra: Record<string, { add: string[]; is24h?: boolean }> = {
    '로얄 크라운': { add: ['픽업 지원', '카드 결제'], is24h: true },
    '노블': { add: ['대리운전 지원'], is24h: true },
    '퍼플 하우스': { add: ['픽업 지원'] },
    '르 메르': { add: ['외국인 응대'] },
    '몽블랑': { add: ['대리운전 지원'] },
    '제우스': { add: ['픽업 지원'] },
  };
  for (const [name, e] of Object.entries(extra)) {
    const s = await prisma.shop.findFirst({ where: { name, ownerId: owner.id } });
    if (!s) continue;
    const fac = [...new Set([...(JSON.parse(s.facilities) as string[]), ...e.add])].slice(0, 6);
    await prisma.shop.update({ where: { id: s.id }, data: { facilities: J(fac), ...(e.is24h ? { is24h: true } : {}) } });
  }
  // 2) 마사지
  const SPA = [
    { name: '라 루체 스파', district: '강남구', area: '청담동', lat: 37.5245, lng: 127.0478, station: '청담역 9번출구 도보 6분', open: '12:00', close: '06:00', is24h: false, imgs: [1, 3, 2],
      fac: ['VIP룸', '커플실', '샤워가능', '발렛 가능', '법인 증빙'], intro: '청담동 한가운데의 프라이빗 스파. 개별 샤워·월풀이 딸린 VIP 스위트에서 아로마·딥티슈 케어를 받으실 수 있습니다.' },
    { name: '오아시스 테라피', district: '서초구', area: '서초동', lat: 37.4925, lng: 127.0262, station: '교대역 7번출구 도보 4분', open: '00:00', close: '00:00', is24h: true, imgs: [2, 4, 1],
      fac: ['샤워가능', '수면실', '주차가능', '카드 결제'], intro: '24시간 열려 있는 서초동 웰니스 라운지. 늦은 접대 뒤에도 조용한 수면실과 스파 케어로 하루를 마무리하실 수 있습니다.' },
    { name: '더 하이드', district: '강남구', area: '역삼동', lat: 37.5009, lng: 127.0386, station: '역삼역 3번출구 도보 3분', open: '11:00', close: '05:00', is24h: false, imgs: [3, 1, 4],
      fac: ['커플실', '프라이빗', '픽업 지원', '법인 증빙'], intro: '역삼동 오피스 거리의 숨은 스파. 커플실과 단독 스위트만 운영해 다른 손님과 마주치지 않습니다.' },
  ];
  for (const [i, v] of SPA.entries()) {
    const ex = await prisma.shop.findFirst({ where: { name: v.name, ownerId: owner.id } });
    const data = {
      ownerId: owner.id, name: v.name, region: '서울', district: v.district, area: v.area,
      address: `서울 ${v.district} ${v.area} ${210 + i * 11}-${2 + i}`, addressDetail: `${3 + i}층`, lat: v.lat, lng: v.lng, station: v.station, phone: '0200000000',
      openTime: v.open, closeTime: v.close, is24h: v.is24h, categories: J(['마사지', '스파']), mainType: '마사지', therapist: '한국', customerGender: 'ALL',
      intro: v.intro + '\n만월연회 멤버는 전담 부장을 통해 예약 시 VIP 의전을 받으실 수 있습니다.',
      notice: '부장 예약 후 방문 · 만 19세 이상 · 건전 마사지 업장', facilities: J(v.fac), benefits: J(['멤버 첫 방문 스위트 업그레이드']),
      images: J(v.imgs.map(k => `/ol/spa-${k}.jpg`)), status: 'APPROVED', isPremium: i !== 1,
    };
    if (ex) await prisma.shop.update({ where: { id: ex.id }, data });
    else await prisma.shop.create({ data: { ...data, viewCount: 400 + i * 230 } });
  }
  // 3) 부장 2명에게 마사지 업장 붙이기
  const spaIds = (await prisma.shop.findMany({ where: { ownerId: owner.id, mainType: '마사지' }, select: { id: true } })).map(s => s.id);
  const ms = await prisma.managerProfile.findMany({ where: { isActive: true }, orderBy: { createdAt: 'asc' }, take: 2 });
  for (const m of ms) {
    const ids = [...new Set([...(JSON.parse(m.shopIds) as string[]), ...spaIds])];
    await prisma.managerProfile.update({ where: { id: m.id }, data: { shopIds: J(ids) } });
  }
  console.log('마사지', spaIds.length, '곳 · 부장', ms.length);
  await prisma.$disconnect();
})();
