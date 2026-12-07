// 샘플 샵 40곳 + 코스 + 후기 넣기 (샵이 하나라도 있으면 멈춤)
// 실행: npx ts-node prisma/seed-shops.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// [지역, 구, 동, 위도, 경도, 역 안내]
const SPOTS: [string, string, string, number, number, string][] = [
  ['서울', '강남구', '역삼동', 37.5006, 127.0364, '역삼역 3번출구 도보 3분'],
  ['서울', '강남구', '논현동', 37.5045, 127.0249, '신논현역 3번출구 도보 5분'],
  ['서울', '강남구', '신사동', 37.5163, 127.0201, '신사역 8번출구 도보 4분'],
  ['서울', '강남구', '삼성동', 37.5088, 127.0631, '삼성역 5번출구 도보 6분'],
  ['서울', '강남구', '대치동', 37.4996, 127.0631, '선릉역 1번출구 도보 7분'],
  ['서울', '서초구', '서초동', 37.4918, 127.0076, '교대역 9번출구 도보 2분'],
  ['서울', '서초구', '방배동', 37.4814, 126.9976, '방배역 2번출구 도보 5분'],
  ['서울', '송파구', '잠실동', 37.5133, 127.1001, '잠실역 10번출구 도보 4분'],
  ['서울', '송파구', '문정동', 37.4859, 127.1225, '문정역 2번출구 도보 3분'],
  ['서울', '마포구', '서교동', 37.5563, 126.9236, '홍대입구역 9번출구 도보 5분'],
  ['서울', '마포구', '합정동', 37.5496, 126.9139, '합정역 7번출구 도보 2분'],
  ['서울', '영등포구', '여의도동', 37.5216, 126.9242, '여의도역 3번출구 도보 6분'],
  ['서울', '영등포구', '영등포동', 37.5157, 126.9077, '영등포역 4번출구 도보 3분'],
  ['서울', '구로구', '구로동', 37.4852, 126.9015, '구로디지털단지역 2번출구 도보 4분'],
  ['서울', '관악구', '신림동', 37.4842, 126.9297, '신림역 4번출구 도보 2분'],
  ['서울', '종로구', '관철동', 37.5689, 126.9861, '종각역 4번출구 도보 3분'],
  ['서울', '중구', '명동', 37.5609, 126.9863, '명동역 6번출구 도보 2분'],
  ['서울', '용산구', '이태원동', 37.5345, 126.9946, '이태원역 1번출구 도보 3분'],
  ['서울', '성동구', '성수동', 37.5446, 127.0557, '성수역 3번출구 도보 4분'],
  ['서울', '광진구', '화양동', 37.5404, 127.0692, '건대입구역 2번출구 도보 3분'],
  ['서울', '노원구', '상계동', 37.6551, 127.0613, '노원역 9번출구 도보 2분'],
  ['서울', '강서구', '마곡동', 37.5602, 126.8254, '마곡나루역 3번출구 도보 2분'],
  ['경기', '성남시', '정자동', 37.3670, 127.1083, '정자역 3번출구 도보 4분'],
  ['경기', '성남시', '서현동', 37.3850, 127.1233, '서현역 4번출구 도보 3분'],
  ['경기', '수원시', '인계동', 37.2650, 127.0320, '수원시청역 9번출구 도보 5분'],
  ['경기', '고양시', '장항동', 37.6584, 126.7700, '정발산역 2번출구 도보 6분'],
  ['경기', '부천시', '상동', 37.5050, 126.7530, '신중동역 4번출구 도보 3분'],
  ['경기', '안양시', '안양동', 37.4018, 126.9227, '안양역 1번출구 도보 2분'],
  ['인천', '남동구', '구월동', 37.4486, 126.7019, '인천시청역 8번출구 도보 4분'],
  ['인천', '연수구', '송도동', 37.3925, 126.6425, '센트럴파크역 3번출구 도보 5분'],
  ['부산', '부산진구', '부전동', 35.1577, 129.0592, '서면역 7번출구 도보 3분'],
  ['부산', '해운대구', '우동', 35.1631, 129.1635, '해운대역 3번출구 도보 4분'],
  ['부산', '수영구', '광안동', 35.1532, 129.1186, '광안역 5번출구 도보 6분'],
  ['부산', '동래구', '온천동', 35.2050, 129.0786, '온천장역 1번출구 도보 3분'],
  ['대구', '중구', '삼덕동', 35.8687, 128.5996, '중앙로역 3번출구 도보 5분'],
  ['대구', '수성구', '범어동', 35.8590, 128.6253, '범어역 2번출구 도보 3분'],
  ['대전', '서구', '둔산동', 36.3510, 127.3785, '시청역 4번출구 도보 5분'],
  ['광주', '서구', '치평동', 35.1520, 126.8513, '상무역 3번출구 도보 6분'],
  ['울산', '남구', '삼산동', 35.5384, 129.3388, '울산시외버스터미널 도보 4분'],
  ['제주', '제주시', '연동', 33.4890, 126.4983, '신제주로터리 도보 5분'],
];

const NAMES = ['힐링타임', '쉼표스파', '라온테라피', '바디앤소울', '온담', '숨결', '가온힐', '포근', '하루쉼', '리프레시룸',
  '더휴', '소담스파', '오아시스', '루나테라피', '모아힐링', '달빛쉼터', '청연', '해담', '노을스파', '블루밍',
  '로즈마리', '숲속쉼', '아토스파', '라벤더룸', '봄날', '느린오후', '한결', '제이힐', '마루테라피', '온새미로',
  '고요', '다온', '휴가온', '보듬', '나무그늘', '별하', '온유', '라임스파', '이음힐링', '수수'];

const TYPES = [
  { main: '스웨디시', cats: ['스웨디시', '아로마', '1인샵'] },
  { main: '아로마', cats: ['아로마', '스웨디시', '커플관리'] },
  { main: '타이', cats: ['타이', '건식/스포츠'] },
  { main: '건식/스포츠', cats: ['건식/스포츠', '스포츠', '한국마사지'] },
  { main: '중국마사지', cats: ['중국마사지', '풋케어'] },
  { main: '한국마사지', cats: ['한국마사지', '아로마'] },
  { main: '풋케어', cats: ['풋케어', '중국마사지'] },
];
const THERAPIST_BY_MAIN: Record<string, string[]> = {
  스웨디시: ['한국', '한국', '베트남'], 아로마: ['한국', '베트남'], 타이: ['태국'], '건식/스포츠': ['한국', '중국'],
  중국마사지: ['중국'], 한국마사지: ['한국'], 풋케어: ['중국', '베트남'],
};
const FAC = ['주차가능', '샤워가능', '커플실', '단체예약', '수면가능'];
const EVENTS = ['첫방문', '앱할인', '단체할인', '코스할인', '후기할인'];
const KW = ['👥 단체로 가기 좋아요', '🚿 샤워 가능해요', '💑 커플로 가기 좋아요', '🅿️ 주차가 편해요', '👔 전문적이에요',
  '😊 친절해요', '🧖 분위기가 편안해요', '💆 마사지가 시원해요', '🔁 재방문 할래요', '✨ 매장이 청결해요',
  '🛋️ 시설이 좋아요', '🔍 관리가 꼼꼼해요', '🎯 맞춤케어 가능해요'];
const REVIEW_TEXT = [
  '관리사님이 뭉친 곳을 정확히 찾아서 풀어 주셨어요. 압도 물어보고 맞춰 주셔서 좋았습니다.',
  '매장이 깨끗하고 조용해서 편하게 쉬다 왔어요. 샤워실도 깔끔했어요.',
  '퇴근하고 들렀는데 어깨가 한결 가벼워졌어요. 다음에 또 올게요.',
  '처음 방문이라 걱정했는데 친절하게 안내해 주셨어요. 앱 할인 받아서 가격도 괜찮았어요.',
  '커플실로 예약했는데 둘 다 만족했어요. 분위기가 아늑해요.',
  '압이 시원하고 시간도 꽉 채워 주셨어요. 역에서 가까워서 찾기 쉬웠습니다.',
  '아로마 향이 은은해서 거의 잠들 뻔했네요. 수면실도 있어서 좋았어요.',
  '친구들이랑 단체로 갔는데 시간 맞춰 한 번에 받을 수 있었어요.',
  '예약 확정이 빨리 와서 편했어요. 관리도 꼼꼼하게 해 주셨습니다.',
  '가격 대비 만족스러웠어요. 주차도 돼서 차 가지고 가기 편해요.',
];

function rnd(seed: number) { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];
function pickN<T>(r: () => number, a: T[], n: number) { const c = [...a]; const out: T[] = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(r() * c.length), 1)[0]); return out; }

async function main() {
  const existing = await prisma.shop.count();
  if (existing > 0) { console.log(`샵이 이미 ${existing}곳 있어서 멈춥니다`); return; }

  const owners = await prisma.user.findMany({ where: { role: 'BUSINESS' }, orderBy: { createdAt: 'asc' }, take: 15, select: { id: true } });
  if (!owners.length) throw new Error('사장님 계정이 없어요 (seed.ts 먼저)');

  // 후기 쓴 손님: 기존 일반 회원 + 모자라면 후기용 계정 만들기
  let reviewers = await prisma.user.findMany({ where: { role: 'USER' }, take: 20, select: { id: true } });
  if (reviewers.length < 8) {
    const hash = await bcrypt.hash(Math.random().toString(36).slice(2) + Date.now(), 10);
    const nick = ['산책하는곰', '퇴근요정', '어깨장인', '주말힐러', '목디스크', '야근러', '마사지덕후', '쉼표'];
    for (let i = 0; i < nick.length; i++) {
      const u = await prisma.user.create({ data: { email: `review${i + 1}@sample.pocketalba`, passwordHash: hash, role: 'USER', nickname: nick[i] } as any, select: { id: true } });
      reviewers.push(u);
    }
  }

  for (let i = 0; i < SPOTS.length; i++) {
    const r = rnd(i * 7919 + 13);
    const [region, district, area, lat0, lng0, station] = SPOTS[i];
    const t = TYPES[i % TYPES.length];
    const is24h = r() < 0.2;
    const open = pick(r, ['10:00', '11:00', '12:00', '14:00']);
    const close = pick(r, ['02:00', '04:00', '05:00', '06:00']);
    const base = pick(r, [60000, 70000, 80000, 90000, 100000]);
    const appPct = pick(r, [0, 5, 10, 10, 15]);
    const events = pickN(r, EVENTS.filter(e => e !== '앱할인' || appPct > 0), 1 + Math.floor(r() * 3));
    if (appPct && !events.includes('앱할인')) events.push('앱할인');
    const name = `${NAMES[i]} ${t.main === '건식/스포츠' ? '스포츠' : t.main}`;
    const imgs = pickN(r, [1, 2, 3, 4, 5, 6, 7, 8], 4).map(n => `/shops/room-${n}.svg`);
    const shop = await prisma.shop.create({
      data: {
        ownerId: owners[i % owners.length].id,
        name,
        region, district, area,
        address: `${region === '서울' ? '서울특별시' : region} ${district} ${area} ${100 + Math.floor(r() * 800)}-${1 + Math.floor(r() * 40)}`,
        addressDetail: `${2 + Math.floor(r() * 6)}층`,
        lat: lat0 + (r() - 0.5) * 0.004,
        lng: lng0 + (r() - 0.5) * 0.004,
        station,
        phone: `0507-${1300 + Math.floor(r() * 600)}-${String(1000 + Math.floor(r() * 9000))}`,
        openTime: is24h ? '00:00' : open,
        closeTime: is24h ? '00:00' : close,
        is24h,
        categories: JSON.stringify(t.cats),
        mainType: t.main,
        therapist: pick(r, THERAPIST_BY_MAIN[t.main]),
        customerGender: r() < 0.15 ? 'FEMALE' : 'ALL',
        intro: `${area} ${station.split(' ')[0]} 앞 ${t.main} 전문 샵이에요.\n숙련된 관리사가 고객님 몸 상태에 맞춰 압과 코스를 조절해 드려요.\n모든 룸은 1인 1실로 쓰고, 수건·가운은 매번 새것으로 드려요.`,
        notice: '예약 시간 10분 전까지 와 주세요.\n노쇼가 반복되면 예약이 제한될 수 있어요.',
        rules: '음주 후 방문은 정중히 사양해요.\n건전한 관리만 하는 곳이에요. 불법·퇴폐 요구 시 바로 관리를 멈추고 나가셔야 해요.',
        facilities: JSON.stringify([...pickN(r, FAC, 2 + Math.floor(r() * 3)), ...(is24h ? ['24시간'] : [])]),
        benefits: JSON.stringify([
          ...(events.includes('첫방문') ? ['첫 방문 고객 1만원 할인'] : []),
          ...(events.includes('단체할인') ? ['3명 이상 예약 시 1인당 5천원 할인'] : []),
          ...(events.includes('코스할인') ? ['오전 11시~오후 5시 전 코스 1만원 할인'] : []),
          ...(events.includes('후기할인') ? ['방문 후기 남기면 다음 방문 5천원 할인'] : []),
        ]),
        eventTags: JSON.stringify(events),
        images: JSON.stringify(imgs),
        appDiscountPct: appPct,
        status: 'APPROVED',
        isPremium: i % 6 === 0,
        jumpedAt: new Date(Date.now() - Math.floor(r() * 72) * 3600e3),
        viewCount: 50 + Math.floor(r() * 3000),
      },
    });

    const group = `${t.main} 관리`;
    const courses = [
      { name: '60분', minutes: 60, price: base, salePrice: base - 10000 },
      { name: '90분', minutes: 90, price: base + 30000, salePrice: base + 20000 },
      { name: '120분', minutes: 120, price: base + 60000, salePrice: base + 40000 },
    ];
    await prisma.shopCourse.createMany({
      data: [
        ...courses.map((c, k) => ({ shopId: shop.id, group, ...c, sortOrder: k })),
        { shopId: shop.id, group: '추가 관리', name: '풋케어 30분', minutes: 30, price: 30000, salePrice: 25000, sortOrder: 10 },
      ],
    });

    // 후기와 확정률 숫자
    const nRev = Math.floor(r() * 9);
    let sum = 0;
    for (let k = 0; k < nRev; k++) {
      const rating = pick(r, [10, 10, 10, 8, 8, 6]);
      sum += rating;
      await prisma.shopReview.create({
        data: {
          shopId: shop.id,
          userId: reviewers[(i + k) % reviewers.length].id,
          rating,
          content: pick(r, REVIEW_TEXT),
          keywords: JSON.stringify(pickN(r, KW, 2 + Math.floor(r() * 3))),
          createdAt: new Date(Date.now() - Math.floor(r() * 60) * 86400e3),
        },
      });
    }
    const decided = 3 + Math.floor(r() * 30);
    const confirm = Math.round(decided * (0.6 + r() * 0.4));
    await prisma.shop.update({
      where: { id: shop.id },
      data: { ratingSum: sum, reviewCount: nRev, decidedCount: decided, confirmCount: confirm, requestCount: decided + Math.floor(r() * 5) },
    });
    console.log(`${i + 1}. ${region} ${district} ${name} (후기 ${nRev})`);
  }
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
