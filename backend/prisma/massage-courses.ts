// 261212: 마사지 필터(관리사·관리 종목·시설·가격)가 실제로 걸리도록 마사지 업장 6곳에 종목·관리사·코스(가격) 채우기 — 여러 번 돌려도 안전
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const J = (v: unknown) => JSON.stringify(v);
type Spa = { name: string; district: string; area: string; lat: number; lng: number; station: string; open: string; close: string; is24h: boolean; imgs: number[];
  th: string; kinds: string[]; fac: string[]; base: number; intro: string; premium: boolean; disc: number };
const SPA: Spa[] = [
  { name: '라 루체 스파', district: '강남구', area: '청담동', lat: 37.5245, lng: 127.0478, station: '청담역 9번출구 도보 6분', open: '12:00', close: '06:00', is24h: false, imgs: [1, 3, 2],
    th: '한국', kinds: ['스웨디시', '아로마', '커플관리'], fac: ['VIP룸', '커플실', '샤워가능', '발렛 가능', '법인 증빙'], base: 140000, premium: true, disc: 10,
    intro: '청담동 한가운데의 프라이빗 스파. 개별 샤워·월풀이 딸린 VIP 스위트에서 아로마·딥티슈 케어를 받으실 수 있습니다.' },
  { name: '오아시스 테라피', district: '서초구', area: '서초동', lat: 37.4925, lng: 127.0262, station: '교대역 7번출구 도보 4분', open: '00:00', close: '00:00', is24h: true, imgs: [2, 4, 1],
    th: '태국', kinds: ['타이마사지', '건식/스포츠', '풋케어'], fac: ['샤워가능', '수면가능', '주차가능', '카드 결제'], base: 90000, premium: false, disc: 0,
    intro: '24시간 열려 있는 서초동 웰니스 라운지. 늦은 접대 뒤에도 조용한 수면실과 스파 케어로 하루를 마무리하실 수 있습니다.' },
  { name: '더 하이드', district: '강남구', area: '역삼동', lat: 37.5009, lng: 127.0386, station: '역삼역 3번출구 도보 3분', open: '11:00', close: '05:00', is24h: false, imgs: [3, 1, 4],
    th: '한국', kinds: ['스웨디시', '1인샵', '커플관리'], fac: ['커플실', '프라이빗', '픽업 지원', '법인 증빙'], base: 120000, premium: true, disc: 5,
    intro: '역삼동 오피스 거리의 숨은 스파. 커플실과 단독 스위트만 운영해 다른 손님과 마주치지 않습니다.' },
  { name: '실크로드 웰니스', district: '중구', area: '을지로동', lat: 37.5662, lng: 126.9910, station: '을지로입구역 6번출구 도보 2분', open: '10:00', close: '04:00', is24h: false, imgs: [4, 2, 3],
    th: '중국', kinds: ['건식/스포츠', '아로마', '풋케어'], fac: ['주차가능', '샤워가능', '단체예약'], base: 80000, premium: false, disc: 15,
    intro: '을지로 호텔가 옆 웰니스 센터. 출장 중인 임원분들을 위한 건식·풋케어 코스가 준비되어 있습니다.' },
  { name: '사이공 블룸', district: '마포구', area: '서교동', lat: 37.5559, lng: 126.9226, station: '홍대입구역 9번출구 도보 5분', open: '13:00', close: '05:00', is24h: false, imgs: [1, 4, 2],
    th: '베트남', kinds: ['아로마', '타이마사지', '스웨디시'], fac: ['샤워가능', '커플실', '카드 결제'], base: 85000, premium: false, disc: 0,
    intro: '서교동 골목의 아늑한 스파. 베트남 관리사가 진행하는 아로마와 허브볼 케어가 인기입니다.' },
  { name: '노르딕 하우스', district: '용산구', area: '한남동', lat: 37.5349, lng: 127.0018, station: '한강진역 1번출구 도보 7분', open: '00:00', close: '00:00', is24h: true, imgs: [3, 2, 1],
    th: '한국', kinds: ['스웨디시', '건식/스포츠', '1인샵'], fac: ['VIP룸', '수면가능', '발렛 가능', '샤워가능'], base: 160000, premium: true, disc: 0,
    intro: '한남동 언덕 위 북유럽풍 스파 하우스. 사우나와 수면 라운지를 갖춘 24시간 프리미엄 업장입니다.' },
];
(async () => {
  const owner = await prisma.user.findUnique({ where: { email: 'ol-partner@seed.oneline' } });
  if (!owner) throw new Error('제휴팀 계정 없음');
  for (const [i, v] of SPA.entries()) {
    const data = {
      ownerId: owner.id, name: v.name, region: '서울', district: v.district, area: v.area,
      address: `서울 ${v.district} ${v.area} ${210 + i * 11}-${2 + i}`, addressDetail: `${3 + (i % 4)}층`, lat: v.lat, lng: v.lng, station: v.station, phone: '0200000000',
      openTime: v.open, closeTime: v.close, is24h: v.is24h, categories: J(v.kinds), mainType: '마사지', therapist: v.th, customerGender: 'ALL',
      intro: v.intro + '\n만월연회 멤버는 전담 부장을 통해 예약 시 VIP 의전을 받으실 수 있습니다.',
      notice: '부장 예약 후 방문 · 만 19세 이상 · 건전 마사지 업장', facilities: J(v.fac), benefits: J(['멤버 첫 방문 스위트 업그레이드']),
      images: J(v.imgs.map(k => `/ol/spa-${k}.jpg`)), status: 'APPROVED', isPremium: v.premium, appDiscountPct: v.disc,
      eventTags: J(v.disc ? ['첫방문', '코스할인'] : []),
    };
    let s = await prisma.shop.findFirst({ where: { name: v.name, ownerId: owner.id } });
    if (s) s = await prisma.shop.update({ where: { id: s.id }, data });
    else s = await prisma.shop.create({ data: { ...data, viewCount: 300 + i * 170 } });
    await prisma.shopCourse.deleteMany({ where: { shopId: s.id } });
    let k = 0;
    for (const kind of v.kinds) for (const [min, mul] of [[60, 1], [90, 1.35]] as const) {
      const price = Math.round((v.base * mul + (kind === '커플관리' ? 60000 : 0)) / 10000) * 10000;
      await prisma.shopCourse.create({ data: { shopId: s.id, group: `${kind} 관리`, name: `${min}분`, minutes: min, price, salePrice: Math.round(price * 0.9 / 10000) * 10000, sortOrder: k++ } });
    }
  }
  console.log('마사지', SPA.length, '곳 코스까지');
  await prisma.$disconnect();
})();
