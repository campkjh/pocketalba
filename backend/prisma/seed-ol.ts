// ONE LINE 프라이빗 멤버십 견본 데이터: 유흥 제휴업장 12곳 · 부장 8명 · ViP 후기 · 커뮤니티 글
// 이미 '제우스' 업장이 있으면 아무것도 안 함. 실행: npx ts-node prisma/seed-ol.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const prisma = new PrismaClient();
let seed = 20261212;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const img = (n: number) => `/ol/venue-${((n - 1) % 8) + 1}.jpg`;
const daysAgo = (d: number, h = 0) => new Date(Date.now() - d * 864e5 - h * 3600e3);

const VENUES = [
  { name: '제우스', type: '룸', district: '강남구', area: '역삼동', lat: 37.5007, lng: 127.0365, station: '역삼역 4번 출구 도보 3분', imgs: [1, 8, 6] },
  { name: '아우라', type: '텐카페', district: '강남구', area: '논현동', lat: 37.5112, lng: 127.0284, station: '신논현역 5번 출구 도보 5분', imgs: [4, 6, 1] },
  { name: '더 블랙', type: '하이퍼', district: '강남구', area: '청담동', lat: 37.5243, lng: 127.0470, station: '청담역 9번 출구 도보 7분', imgs: [1, 7, 8] },
  { name: '오페라', type: '룸', district: '강남구', area: '삼성동', lat: 37.5089, lng: 127.0590, station: '삼성역 6번 출구 도보 4분', imgs: [7, 1, 2] },
  { name: '엘리시움', type: '텐카페', district: '강남구', area: '신사동', lat: 37.5205, lng: 127.0227, station: '신사역 8번 출구 도보 6분', imgs: [6, 4, 2] },
  { name: '노블', type: '하이퍼', district: '강남구', area: '역삼동', lat: 37.4990, lng: 127.0300, station: '강남역 1번 출구 도보 5분', imgs: [8, 1, 3] },
  { name: '스타 라이브', type: '노래방', district: '서초구', area: '서초동', lat: 37.4925, lng: 127.0240, station: '강남역 9번 출구 도보 4분', imgs: [3, 6, 8] },
  { name: '퍼플 하우스', type: '노래방', district: '강남구', area: '논현동', lat: 37.5130, lng: 127.0330, station: '논현역 3번 출구 도보 5분', imgs: [3, 4, 7] },
  { name: '몽블랑', type: '바', district: '강남구', area: '청담동', lat: 37.5225, lng: 127.0420, station: '압구정로데오역 도보 6분', imgs: [2, 6, 4] },
  { name: '라운지 세븐', type: '라운지', district: '강남구', area: '압구정동', lat: 37.5270, lng: 127.0285, station: '압구정역 3번 출구 도보 4분', imgs: [4, 2, 6] },
  { name: '르 메르', type: '룸', district: '영등포구', area: '여의도동', lat: 37.5218, lng: 126.9245, station: '여의도역 3번 출구 도보 5분', imgs: [7, 8, 1] },
  { name: '로얄 크라운', type: '하이퍼', district: '송파구', area: '잠실동', lat: 37.5115, lng: 127.0830, station: '잠실새내역 4번 출구 도보 3분', imgs: [8, 7, 4] },
];

const INTRO: Record<string, string[]> = {
  룸: ['프라이빗 룸 전 객실 방음 시공, 접대와 비즈니스 미팅에 맞춘 정통 룸입니다.', '대형 VIP룸부터 소규모 룸까지, 인원과 목적에 맞춰 안내해 드립니다.'],
  텐카페: ['깔끔한 시스템과 정찰제로 처음 오셔도 편안한 텐카페입니다.', '세련된 인테리어와 정갈한 응대로 2차 자리에 잘 어울립니다.'],
  하이퍼: ['넓은 홀과 프라이빗 룸을 함께 갖춘 하이퍼 퍼블릭입니다.', '최신 음향과 조명, 단체 행사도 무리 없이 진행됩니다.'],
  노래방: ['최신 곡이 매주 업데이트되는 프리미엄 노래방입니다.', '룸마다 고급 음향 장비와 넓은 소파를 갖췄습니다.'],
  바: ['싱글몰트와 빈티지 와인 셀렉션을 갖춘 조용한 위스키 바입니다.', '바텐더가 취향에 맞춰 한 잔을 추천해 드립니다.'],
  라운지: ['도심 야경이 보이는 루프탑 라운지, 칵테일과 샴페인이 준비되어 있습니다.'],
};
const FAC = [['VIP룸', '발렛 가능', '전담 의전', '법인 증빙'], ['VIP룸', '발렛 가능', '프라이빗', '위스키'], ['VIP룸', '전담 의전', '법인 증빙', '단체예약'], ['발렛 가능', '프라이빗', '위스키', '법인 증빙']];
const BENEFIT = ['멤버 방문 시 웰컴 샴페인 1병', '멤버 전용 VIP룸 우선 배정', '법인 이용 시 증빙 서류 일괄 발급', '첫 방문 멤버 기본 세팅 업그레이드'];

const MEMBERS = [
  { nick: 'K대표', tier: 'BLACK' }, { nick: '청담 J', tier: 'GOLD' }, { nick: '여의도 박이사', tier: 'GOLD' },
  { nick: 'M&A 최', tier: 'BLACK' }, { nick: '판교 L', tier: 'GOLD' }, { nick: '한남 S', tier: 'SIGNATURE' },
  { nick: '역삼직장인', tier: null }, { nick: '밤산책', tier: null },
];
const REVIEWS = [
  '거래처 접대로 방문했는데 응대가 정말 매끄러웠습니다. 부장님이 미리 룸을 세팅해 두셔서 기다림이 없었어요.',
  '분위기가 차분하고 방음이 잘 돼서 대화하기 좋았습니다. 법인 증빙도 깔끔하게 받았어요.',
  '멤버 웰컴 샴페인 서비스가 기분 좋았고, 전체적으로 퀄리티가 높습니다. 재방문 의사 있습니다.',
  '발렛부터 입장까지 동선이 편했습니다. 직원분들이 과하지 않게 챙겨주셔서 좋았어요.',
  '음향이 좋고 룸이 넓어서 단체 회식으로 딱이었습니다. 다음 분기 행사도 여기로 잡으려고요.',
  '정찰제라 계산이 투명했고, 부장님 안내대로 진행돼서 신경 쓸 게 없었습니다.',
  '조용하게 한잔하기 좋은 곳. 바텐더 추천 위스키가 훌륭했습니다.',
  '처음 방문이었는데 컨시어지에서 미리 연락을 넣어줘서 VIP룸으로 안내받았습니다.',
];

const MANAGERS = [
  { name: '김부장', photo: 1, areas: ['강남', '역삼'], shops: ['제우스', '노블'], status: 'AVAILABLE', rec: true, head: '강남 룸·하이퍼 12년차, 정찰제로 투명하게 안내합니다', views: 1840, asks: 312 },
  { name: '이부장', photo: 2, areas: ['논현', '신사'], shops: ['아우라', '엘리시움'], status: 'AVAILABLE', rec: true, head: '텐카페 전문, 처음 오시는 분도 편하게 모십니다', views: 1320, asks: 244 },
  { name: '박부장', photo: 3, areas: ['청담', '압구정'], shops: ['더 블랙', '몽블랑', '라운지 세븐'], status: 'BUSY', rec: true, head: '청담 하이퍼·바 라인, 접대 자리 맞춤 세팅', views: 980, asks: 171 },
  { name: '최부장', photo: 4, areas: ['삼성', '선릉'], shops: ['오페라'], status: 'AVAILABLE', rec: false, head: '삼성동 오페라 전담, 법인 고객 다수 응대', views: 760, asks: 132 },
  { name: '정부장', photo: 1, areas: ['서초', '강남'], shops: ['스타 라이브', '퍼플 하우스'], status: 'AVAILABLE', rec: false, head: '노래방 단체 예약 전문, 30인 이상 행사 가능', views: 540, asks: 88 },
  { name: '강부장', photo: 2, areas: ['여의도'], shops: ['르 메르'], status: 'OFF', rec: false, head: '여의도 금융권 접대 전문 부장', views: 610, asks: 97 },
  { name: '윤부장', photo: 3, areas: ['잠실', '송파'], shops: ['로얄 크라운'], status: 'AVAILABLE', rec: false, head: '잠실 하이퍼 로얄 크라운 전담', views: 430, asks: 64 },
  { name: '한부장', photo: 4, areas: ['강남', '청담', '논현'], shops: ['제우스', '더 블랙', '아우라'], status: 'BUSY', rec: false, head: '강남 전 라인 안내, 실시간 자리 확인해 드립니다', views: 890, asks: 150 },
];

const VIP_POSTS: [string, string, string][] = [
  ['업장후기', '삼성동 오페라 법인 접대 후기 (6인)', '지난주 거래처 6분 모시고 다녀왔습니다. 최부장님이 미리 VIP룸 잡아주셔서 도착하자마자 바로 착석했고, 법인 증빙도 다음날 메일로 받았습니다. 접대 자리로는 강남권에서 손꼽히는 수준이라고 봅니다.'],
  ['의전·예약', '컨시어지 통해 금요일 22시 예약 잡는 팁', '금요일은 20시 전에 컨시어지에 요청하시면 거의 원하는 룸으로 배정됩니다. 21시 넘어가면 대형 룸은 어렵더라고요. 인원 변동 있으면 미리 말씀드리는 게 좋습니다.'],
  ['멤버십', 'GOLD → BLACK 업그레이드 해보신 분?', '월 디파짓 차이 말고 체감되는 차이가 있는지 궁금합니다. 전담 컨시어지가 붙는 게 실제로 많이 편한가요?'],
  ['제휴소식', '청담 몽블랑 멤버 전용 위스키 리스트 추가', '몽블랑에 멤버 전용 싱글몰트 리스트가 새로 들어왔다고 합니다. 박부장님 통해 예약하면 첫 잔 서비스도 있다네요.'],
  ['업장후기', '여의도 르 메르, 조용한 비즈니스 미팅용으로 추천', '방음이 정말 잘 되어 있어서 중요한 얘기 나누기 좋았습니다. 늦은 시간에도 응대가 차분했어요.'],
  ['의전·예약', '공항 픽업 → 디너 → 2차까지 의전 받아본 후기', 'BLACK 등급 의전으로 해외 바이어 모셨습니다. 공항 픽업부터 2차 이동까지 차량이 대기해서 동선이 완벽했습니다. 바이어 반응이 아주 좋았어요.'],
  ['멤버십', '법인 비용처리 관련 정리 (세무사 확인)', '업무 관련 접대 이용분은 증빙 지원 받아 처리 가능하고, 개인적 이용이나 미사용 디파짓은 해당 안 됩니다. 계약서상 문구도 확인해 보세요.'],
  ['제휴소식', '12월 연말 행사 시즌 단체 예약 오픈', '연말 송년회 시즌 단체 예약이 열렸습니다. 하이퍼 라인은 30인 이상도 가능하다고 하니 일찍 잡으시길 권합니다.'],
];
const FREE_POSTS: [string, string, string][] = [
  ['자유', '강남 하이퍼 처음 가보는데 매너 같은 거 있나요?', '회사 회식으로 처음 가게 됐는데 알아둬야 할 게 있을까요? 복장이나 예약 방법 같은 거요.'],
  ['질문', '부장님한테 문의할 때 뭐라고 말하면 되나요?', '"원라인 보고 연락드렸다"고 하면 된다는데 인원, 시간 말고 또 알려드려야 할 게 있을까요?'],
  ['정보', '노래방 단체 예약 시 인원별 룸 크기 정리', '10인 이하 중형, 10~20인 대형, 20인 이상은 파티룸으로 잡는 게 무난합니다. 정부장님이 정리해 주신 내용 공유합니다.'],
  ['업장후기', '논현 아우라 다녀왔습니다', '시스템이 깔끔하고 정찰제라 마음 편했습니다. 인테리어도 새로 해서 분위기 좋았어요.'],
  ['자유', '연말 회식 장소 추천 부탁드려요', '15명 정도 팀 회식인데 1차 끝나고 2차로 갈 만한 곳 추천 부탁드립니다. 강남이나 잠실이면 좋겠어요.'],
  ['정보', '발렛 되는 제휴업장 모아봤습니다', '제우스, 오페라, 더 블랙, 르 메르, 로얄 크라운은 발렛 가능합니다. 금요일엔 대기 있으니 여유 있게 가세요.'],
  ['질문', '체험하기 신청하면 비용이 드나요?', '멤버십 가입 전에 체험하기가 있던데 체험 이용료가 따로 있는지 궁금합니다.'],
];

async function main() {
  if (await prisma.shop.findFirst({ where: { name: '제우스' } })) { console.log('이미 있음 — 건너뜀'); return; }
  const hash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
  const mkUser = (email: string, data: Record<string, unknown> = {}) =>
    prisma.user.upsert({ where: { email }, update: {}, create: { email, passwordHash: hash, adultVerifiedAt: new Date(), ...data } });

  const owner = await mkUser('ol-partner@seed.oneline', { role: 'BUSINESS', nickname: '원라인 제휴팀' });
  const members = [];
  for (let i = 0; i < MEMBERS.length; i++) {
    const m = MEMBERS[i];
    members.push(await mkUser(`ol-member${i + 1}@seed.oneline`, {
      nickname: m.nick, membershipTier: m.tier, membershipUntil: m.tier ? new Date(Date.now() + 300 * 864e5) : null,
    }));
  }

  const shopByName = new Map<string, string>();
  for (let i = 0; i < VENUES.length; i++) {
    const v = VENUES[i];
    const s = await prisma.shop.create({
      data: {
        ownerId: owner.id, name: v.name, region: '서울', district: v.district, area: v.area,
        address: `서울 ${v.district} ${v.area} ${100 + i * 7}-${3 + (i % 5)}`, addressDetail: `${2 + (i % 4)}층`,
        lat: v.lat, lng: v.lng, station: v.station, phone: '0200000000',
        openTime: v.type === '바' ? '19:00' : '20:00', closeTime: '05:00',
        categories: JSON.stringify([v.type, ...(v.type === '룸' ? ['접대'] : v.type === '하이퍼' ? ['단체'] : [])]),
        mainType: v.type, therapist: '한국', customerGender: 'ALL',
        intro: pick(INTRO[v.type]) + '\n원라인 멤버는 전담 부장을 통해 예약 시 VIP 의전을 받으실 수 있습니다.',
        notice: '부장 예약 후 방문 · 드레스코드 비즈니스 캐주얼 이상 · 만 19세 이상',
        facilities: JSON.stringify(FAC[i % FAC.length]),
        benefits: JSON.stringify([BENEFIT[i % BENEFIT.length]]),
        images: JSON.stringify(v.imgs.map(img)),
        status: 'APPROVED', isPremium: i < 8, viewCount: 300 + Math.floor(rnd() * 1500),
      },
    });
    shopByName.set(v.name, s.id);

    // 후기
    const n = 3 + Math.floor(rnd() * 4);
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const sv = rnd() < 0.8 ? 5 : 4, cd = rnd() < 0.7 ? 5 : 4, st = rnd() < 0.75 ? 5 : 4;
      const stars = Math.round((sv + cd + st) / 3);
      sum += stars * 2;
      await prisma.shopReview.create({
        data: {
          shopId: s.id, userId: members[(i + k) % members.length].id, rating: stars * 2,
          scoreService: sv, scoreCondition: cd, scoreSatisfy: st,
          content: REVIEWS[(i * 3 + k) % REVIEWS.length], createdAt: daysAgo(k * 4 + i, k * 3),
        },
      });
    }
    await prisma.shop.update({ where: { id: s.id }, data: { ratingSum: sum, reviewCount: n } });
  }

  // 부장
  for (let i = 0; i < MANAGERS.length; i++) {
    const m = MANAGERS[i];
    const u = await mkUser(`ol-manager${i + 1}@seed.oneline`, { role: 'BUSINESS', nickname: m.name });
    await prisma.managerProfile.create({
      data: {
        userId: u.id, name: m.name, photoUrl: `/ol/manager-${m.photo}.jpg`, phone: `0100000${String(1000 + i).padStart(4, '0')}`,
        kakaoId: null, areas: JSON.stringify(m.areas), shopIds: JSON.stringify(m.shops.map(x => shopByName.get(x)).filter(Boolean)),
        headline: m.head,
        intro: `${m.areas.join('·')} 일대 제휴업장을 담당하고 있습니다.\n인원·시간·예산만 말씀해 주시면 가장 맞는 룸으로 바로 잡아드립니다.\n원라인 멤버는 웰컴 서비스와 VIP룸 우선 배정이 적용됩니다.`,
        status: m.status, adUntil: new Date(Date.now() + 365 * 864e5), recommendUntil: m.rec ? new Date(Date.now() + 365 * 864e5) : null,
        viewCount: m.views, inquiryCount: m.asks,
      },
    });
  }

  // 커뮤니티
  await prisma.communityPost.create({ data: { authorId: owner.id, board: 'VIP', tag: '제휴소식', title: 'ViP 커뮤니티 이용 안내', isNotice: true, content: 'ViP 커뮤니티는 멤버십 회원과 제휴 부장님만 이용할 수 있는 공간입니다.\n업장·부장 실명 비방, 연락처 게시, 광고성 글은 예고 없이 숨김 처리됩니다.', viewCount: 2140, createdAt: daysAgo(20) } });
  await prisma.communityPost.create({ data: { authorId: owner.id, board: 'FREE', tag: '정보', title: '자유 커뮤니티 운영 원칙', isNotice: true, content: '성인 인증 회원 누구나 글을 쓸 수 있는 공간입니다.\n개인정보·연락처·불법 정보 공유는 금지되며, 신고 3회 누적 시 글이 숨겨집니다.', viewCount: 1650, createdAt: daysAgo(20) } });
  for (let i = 0; i < VIP_POSTS.length; i++) {
    const [tag, title, content] = VIP_POSTS[i];
    await prisma.communityPost.create({ data: { authorId: members[i % 6].id, board: 'VIP', tag, title, content, viewCount: 120 + Math.floor(rnd() * 900), likeCount: Math.floor(rnd() * 30), createdAt: daysAgo(i * 1.3, i * 2) } });
  }
  for (let i = 0; i < FREE_POSTS.length; i++) {
    const [tag, title, content] = FREE_POSTS[i];
    await prisma.communityPost.create({ data: { authorId: members[(i + 3) % members.length].id, board: 'FREE', tag, title, content, viewCount: 60 + Math.floor(rnd() * 600), likeCount: Math.floor(rnd() * 15), createdAt: daysAgo(i * 0.9, i * 3) } });
  }
  console.log('완료: 업장', VENUES.length, '· 부장', MANAGERS.length, '· 글', VIP_POSTS.length + FREE_POSTS.length + 2);
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
