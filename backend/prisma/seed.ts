import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Admin user — 비밀번호는 코드에 두지 않음. SEED_ADMIN_PASSWORD 없으면 무작위로 만들고 한 번만 출력
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || require('crypto').randomBytes(12).toString('base64url');
  const hash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: 'admin@pocketrecruit.com' },
    update: {},
    create: { email: 'admin@pocketrecruit.com', passwordHash: hash, role: 'ADMIN' },
  });

  // System config
  const configs = [
    { key: 'referral_credit_reward', value: '100' },
    { key: 'jump_credit_cost', value: '10' },
    { key: 'banner_top_credit_cost', value: '50' },
    { key: 'banner_side_credit_cost', value: '30' },
    { key: 'job_post_duration_days', value: '14' },
    { key: 'job_post_credit_cost', value: '100' },
    { key: 'credit_alert_threshold', value: '20' },
    { key: 'credit_mid_threshold_pct', value: '50' },
    { key: 'banner_hero_slide_credit_cost', value: '200' },
    { key: 'map_credit_cost_per_hour', value: '5' },
    { key: 'map_billing_interval_minutes', value: '60' },
  ];
  for (const c of configs) {
    await prisma.systemConfig.upsert({ where: { key: c.key }, update: {}, create: c });
  }

  // Keywords
  const jobKeywords = ['초보 가능', '당일 지급', 'VIP 우대', '경력자 우대', '주말 가능', '평일 가능', '유연근무', '즉시 출근'];
  const benefitKeywords = ['팁 포함', '보장 카운트', '노 압박', '고수익', '자유 출퇴근', '숙소 제공', '교통비 지원', '식사 제공'];
  for (const name of jobKeywords) {
    await prisma.keyword.upsert({ where: { name }, update: {}, create: { name, type: 'JOB' } });
  }
  for (const name of benefitKeywords) {
    await prisma.keyword.upsert({ where: { name }, update: {}, create: { name, type: 'BENEFIT' } });
  }

  // Coupon
  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: { code: 'WELCOME10', type: 'DISCOUNT_PERCENT', value: 10, description: '신규 가입 10% 할인 쿠폰', isActive: true },
  });

  // Community categories
  const cats = [
    { name: '자유게시판', sortOrder: 0 },
    { name: '정보공유', sortOrder: 1 },
    { name: '질문답변', sortOrder: 2 },
    { name: '후기', sortOrder: 3 },
  ];
  for (const c of cats) {
    const existing = await prisma.communityCategory.findFirst({ where: { name: c.name } });
    if (!existing) await prisma.communityCategory.create({ data: c });
  }

  // Skip if data already seeded
  const jobCount = await prisma.jobPost.count();
  if (jobCount >= 100) {
    console.log('Seed already done.');
    return;
  }

  const bHash = await bcrypt.hash('test1234', 10);
  const allKeywords = await prisma.keyword.findMany();
  const kwMap = Object.fromEntries(allKeywords.map(k => [k.name, k.id]));

  const BUSINESSES = [
    { email: 'galaxy_vip@pocket.com', name: '갤럭시 VIP 라운지', phone: '010-1001-0001', industry: 'ROOM_SALON', kakao: 'galaxy_vip' },
    { email: 'platinum@pocket.com', name: '플래티넘 클럽', phone: '010-1001-0002', industry: 'ROOM_SALON', kakao: 'platinum_club' },
    { email: 'diamond_lounge@pocket.com', name: '다이아몬드 라운지', phone: '010-1001-0003', industry: 'ROOM_SALON', kakao: 'diamond_lounge' },
    { email: 'sky_lounge@pocket.com', name: '스카이 라운지', phone: '010-1001-0004', industry: 'ROOM_SALON', kakao: 'sky_lounge' },
    { email: 'rose_club@pocket.com', name: '로즈 클럽', phone: '010-1001-0005', industry: 'ROOM_SALON', kakao: 'rose_club' },
    { email: 'star_karaoke@pocket.com', name: '스타 노래방', phone: '010-1001-0006', industry: 'KARAOKE', kakao: 'star_kr' },
    { email: 'melody_kr@pocket.com', name: '멜로디 노래방', phone: '010-1001-0007', industry: 'KARAOKE', kakao: 'melody_kr' },
    { email: 'music_box@pocket.com', name: '뮤직박스', phone: '010-1001-0008', industry: 'KARAOKE', kakao: 'musicbox' },
    { email: 'luxury_spa@pocket.com', name: '럭셔리 스파', phone: '010-1001-0009', industry: 'MASSAGE', kakao: 'luxury_spa' },
    { email: 'healing_touch@pocket.com', name: '힐링터치', phone: '010-1001-0010', industry: 'MASSAGE', kakao: 'healing_touch' },
    { email: 'nature_spa@pocket.com', name: '자연 스파', phone: '010-1001-0011', industry: 'MASSAGE', kakao: 'nature_spa' },
    { email: 'golden_room@pocket.com', name: '골든룸', phone: '010-1001-0012', industry: 'ROOM_SALON', kakao: 'golden_room' },
    { email: 'crystal_karaoke@pocket.com', name: '크리스탈 노래방', phone: '010-1001-0013', industry: 'KARAOKE', kakao: 'crystal_kr' },
    { email: 'ocean_spa@pocket.com', name: '오션 스파', phone: '010-1001-0014', industry: 'MASSAGE', kakao: 'ocean_spa' },
    { email: 'royal_club@pocket.com', name: '로얄 클럽', phone: '010-1001-0015', industry: 'ROOM_SALON', kakao: 'royal_club' },
  ];

  type JobData = {
    title: string; salaryType: string; salaryMin?: number; salaryMax?: number;
    employmentType: string; regionCity: string; regionDetail: string;
    industry: string; description: string;
    keywords: string[]; benefits: string[];
  };

  const JOB_POOL: JobData[] = [
    // ROOM_SALON - 서울
    { title: '강남 VIP 룸살롱 도우미 급구 🔥', salaryType: 'HOURLY', salaryMin: 150000, salaryMax: 300000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'ROOM_SALON', description: '강남 최고급 VIP 라운지에서 함께 일하실 분을 모십니다.\n\n✅ 일급 15~30만원\n✅ 당일 지급\n✅ 초보자 환영\n✅ 편한 분위기\n✅ VIP 손님 위주', keywords: ['초보 가능', '당일 지급', 'VIP 우대'], benefits: ['팁 포함', '보장 카운트', '고수익'] },
    { title: '홍대 프리미엄 룸 경력직 모집', salaryType: 'HOURLY', salaryMin: 200000, salaryMax: 500000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '마포구', industry: 'ROOM_SALON', description: '홍대 핫플레이스 프리미엄 룸\n\n💰 일급 20~50만원\n✅ 경력자 우대\n✅ 주말 특별 수당\n✅ 편안한 팀 분위기', keywords: ['경력자 우대', 'VIP 우대', '주말 가능'], benefits: ['팁 포함', '고수익', '자유 출퇴근'] },
    { title: '이태원 글로벌 라운지 도우미', salaryType: 'HOURLY', salaryMin: 180000, salaryMax: 350000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '용산구', industry: 'ROOM_SALON', description: '이태원 국제적인 분위기의 글로벌 라운지\n\n💵 일급 18~35만원\n✅ 외국인 손님 많음\n✅ 영어 가능자 우대\n✅ 다양한 국적 고객', keywords: ['경력자 우대', '평일 가능'], benefits: ['팁 포함', '고수익'] },
    { title: '신촌 클럽 신규 오픈 모집', salaryType: 'HOURLY', salaryMin: 130000, salaryMax: 250000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '서대문구', industry: 'ROOM_SALON', description: '신촌 대학가 신규 오픈 클럽!\n\n🎉 오픈 특별 보너스\n✅ 교통비 지원\n✅ 깔끔한 신축 건물\n✅ 주차 가능', keywords: ['초보 가능', '당일 지급', '즉시 출근'], benefits: ['보장 카운트', '노 압박', '교통비 지원'] },
    { title: '강동 룸살롱 주말 도우미 모집', salaryType: 'HOURLY', salaryMin: 160000, salaryMax: 280000, employmentType: 'CONTRACT', regionCity: '서울', regionDetail: '강동구', industry: 'ROOM_SALON', description: '강동구 최고 인기 업소\n\n✅ 주말 우선 모집\n✅ 평일도 가능\n✅ 보장 카운트 제공', keywords: ['주말 가능', '초보 가능'], benefits: ['보장 카운트', '팁 포함'] },
    { title: '압구정 하이엔드 라운지 도우미', salaryType: 'HOURLY', salaryMin: 250000, salaryMax: 600000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'ROOM_SALON', description: '압구정 최상급 하이엔드 라운지\n\n💎 일급 25~60만원\n✅ 최고 수준 서비스\n✅ VIP 전용\n✅ 고품격 환경', keywords: ['VIP 우대', '경력자 우대'], benefits: ['팁 포함', '고수익', '자유 출퇴근'] },
    { title: '명동 비즈니스 라운지 직원 모집', salaryType: 'MONTHLY', salaryMin: 2500000, salaryMax: 4000000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '중구', industry: 'ROOM_SALON', description: '명동 비즈니스 중심 라운지\n\n💰 월급 250~400만원\n✅ 외국인 손님 다수\n✅ 안정적 수입\n✅ 복지 우수', keywords: ['경력자 우대', '평일 가능'], benefits: ['팁 포함', '고수익', '식사 제공'] },
    { title: '여의도 금융가 VIP 룸 모집', salaryType: 'HOURLY', salaryMin: 200000, salaryMax: 450000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '영등포구', industry: 'ROOM_SALON', description: '여의도 금융가 VIP 전용 룸\n\n💵 일급 20~45만원\n✅ 법인 손님 위주\n✅ 고급스러운 환경', keywords: ['VIP 우대', '경력자 우대'], benefits: ['팁 포함', '보장 카운트', '고수익'] },

    // ROOM_SALON - 지방
    { title: '부산 해운대 클럽 도우미 모집', salaryType: 'HOURLY', salaryMin: 150000, salaryMax: 300000, employmentType: 'EMPLOYMENT', regionCity: '부산', regionDetail: '해운대구', industry: 'ROOM_SALON', description: '해운대 바닷가 최고의 클럽!\n\n✅ 일급 15~30만원\n✅ 숙소 제공 가능\n✅ 초보 환영', keywords: ['초보 가능', '당일 지급'], benefits: ['숙소 제공', '팁 포함', '보장 카운트'] },
    { title: '부산 서면 프리미엄 룸 경력 모집', salaryType: 'HOURLY', salaryMin: 180000, salaryMax: 380000, employmentType: 'EMPLOYMENT', regionCity: '부산', regionDetail: '부산진구', industry: 'ROOM_SALON', description: '서면 최고급 룸\n\n💰 일급 18~38만원\n✅ 경력자 우대\n✅ 고수익 보장', keywords: ['경력자 우대', 'VIP 우대'], benefits: ['팁 포함', '고수익'] },
    { title: '대구 동성로 클럽 신규 오픈', salaryType: 'HOURLY', salaryMin: 140000, salaryMax: 260000, employmentType: 'EMPLOYMENT', regionCity: '대구', regionDetail: '중구', industry: 'ROOM_SALON', description: '동성로 신규 오픈 클럽\n\n🎉 오픈 특별 혜택\n✅ 즉시 근무 가능\n✅ 편한 분위기', keywords: ['초보 가능', '즉시 출근', '당일 지급'], benefits: ['보장 카운트', '노 압박'] },
    { title: '인천 송도 하이엔드 라운지', salaryType: 'HOURLY', salaryMin: 170000, salaryMax: 320000, employmentType: 'EMPLOYMENT', regionCity: '인천', regionDetail: '연수구', industry: 'ROOM_SALON', description: '송도 국제도시 하이엔드 라운지\n\n✅ 일급 17~32만원\n✅ 외국인 손님 다수\n✅ 고급 환경', keywords: ['경력자 우대', '평일 가능'], benefits: ['팁 포함', '고수익'] },
    { title: '광주 충장로 클럽 도우미 모집', salaryType: 'HOURLY', salaryMin: 130000, salaryMax: 240000, employmentType: 'EMPLOYMENT', regionCity: '광주', regionDetail: '동구', industry: 'ROOM_SALON', description: '충장로 핫플레이스!\n\n✅ 일급 13~24만원\n✅ 숙소 알선 가능\n✅ 편한 분위기', keywords: ['초보 가능', '즉시 출근'], benefits: ['숙소 제공', '노 압박'] },
    { title: '수원 인계동 룸살롱 급구', salaryType: 'HOURLY', salaryMin: 150000, salaryMax: 280000, employmentType: 'EMPLOYMENT', regionCity: '수원', regionDetail: '팔달구', industry: 'ROOM_SALON', description: '인계동 최고 인기 업소\n\n✅ 일급 15~28만원\n✅ 당일 지급\n✅ 초보 OK', keywords: ['초보 가능', '당일 지급'], benefits: ['팁 포함', '보장 카운트'] },

    // KARAOKE - 서울
    { title: '강남 프리미엄 노래방 도우미 ⭐', salaryType: 'HOURLY', salaryMin: 15000, salaryMax: 25000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'KARAOKE', description: '강남 최고급 노래방!\n\n💵 시급 15,000~25,000원\n✅ 시간 자유 선택\n✅ 당일 정산\n✅ 학생 가능', keywords: ['초보 가능', '평일 가능', '주말 가능'], benefits: ['자유 출퇴근', '노 압박', '당일 지급'] },
    { title: '홍대 노래방 주말 모집 (고수익)', salaryType: 'HOURLY', salaryMin: 18000, salaryMax: 30000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '마포구', industry: 'KARAOKE', description: '홍대 유명 노래방\n\n💰 시급 18,000~30,000원\n✅ 주말 특별 수당\n✅ 즐거운 분위기\n✅ 보장 카운트', keywords: ['주말 가능', '초보 가능'], benefits: ['보장 카운트', '팁 포함', '고수익'] },
    { title: '신촌 대학가 노래방 알바 모집', salaryType: 'HOURLY', salaryMin: 12000, salaryMax: 20000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '서대문구', industry: 'KARAOKE', description: '신촌 대학가 인기 노래방\n\n💵 시급 12,000~20,000원\n✅ 대학생 우대\n✅ 자유로운 스케줄', keywords: ['초보 가능', '유연근무', '평일 가능'], benefits: ['자유 출퇴근', '노 압박'] },
    { title: '이태원 글로벌 노래방 도우미', salaryType: 'HOURLY', salaryMin: 20000, salaryMax: 35000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '용산구', industry: 'KARAOKE', description: '이태원 외국인 많은 노래방\n\n💵 시급 20,000~35,000원\n✅ 외국어 가능자 우대\n✅ 팁 수입 많음', keywords: ['경력자 우대', '유연근무'], benefits: ['팁 포함', '고수익'] },
    { title: '강북 VIP 노래방 도우미 급구', salaryType: 'HOURLY', salaryMin: 13000, salaryMax: 22000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '노원구', industry: 'KARAOKE', description: '강북 VIP 노래방\n\n✅ 시급 13,000~22,000원\n✅ 당일 지급\n✅ 즉시 출근 가능', keywords: ['초보 가능', '즉시 출근', '당일 지급'], benefits: ['보장 카운트', '교통비 지원'] },
    { title: '건대 노래방 알바 (파트타임)', salaryType: 'HOURLY', salaryMin: 14000, salaryMax: 23000, employmentType: 'CONTRACT', regionCity: '서울', regionDetail: '광진구', industry: 'KARAOKE', description: '건대 주변 인기 노래방\n\n💵 시급 14,000~23,000원\n✅ 파트타임 가능\n✅ 시간 협의', keywords: ['초보 가능', '유연근무', '평일 가능'], benefits: ['자유 출퇴근', '식사 제공'] },
    { title: '명동 관광지 노래방 도우미', salaryType: 'HOURLY', salaryMin: 16000, salaryMax: 28000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '중구', industry: 'KARAOKE', description: '명동 관광지 외국인 전용 노래방\n\n💰 시급 16,000~28,000원\n✅ 외국어 우대\n✅ 팁 수입 다수', keywords: ['경력자 우대', '평일 가능'], benefits: ['팁 포함', '고수익'] },

    // KARAOKE - 지방
    { title: '부산 서면 노래방 도우미 모집', salaryType: 'HOURLY', salaryMin: 14000, salaryMax: 24000, employmentType: 'EMPLOYMENT', regionCity: '부산', regionDetail: '부산진구', industry: 'KARAOKE', description: '서면 최고 인기 노래방!\n\n✅ 시급 14,000~24,000원\n✅ 숙소 제공\n✅ 초보 환영', keywords: ['초보 가능', '즉시 출근'], benefits: ['숙소 제공', '보장 카운트'] },
    { title: '대구 동성로 노래방 알바', salaryType: 'HOURLY', salaryMin: 13000, salaryMax: 21000, employmentType: 'EMPLOYMENT', regionCity: '대구', regionDetail: '중구', industry: 'KARAOKE', description: '동성로 유명 노래방\n\n✅ 시급 13,000~21,000원\n✅ 당일 정산\n✅ 자유로운 시간', keywords: ['초보 가능', '당일 지급', '유연근무'], benefits: ['자유 출퇴근', '노 압박'] },
    { title: '인천 부평 노래방 경력 모집', salaryType: 'HOURLY', salaryMin: 15000, salaryMax: 26000, employmentType: 'EMPLOYMENT', regionCity: '인천', regionDetail: '부평구', industry: 'KARAOKE', description: '부평 최대 노래방 체인\n\n💰 시급 15,000~26,000원\n✅ 경력자 우대\n✅ 안정적 수입', keywords: ['경력자 우대', '평일 가능', '주말 가능'], benefits: ['보장 카운트', '교통비 지원'] },
    { title: '광주 상무지구 노래방 도우미', salaryType: 'HOURLY', salaryMin: 12000, salaryMax: 20000, employmentType: 'EMPLOYMENT', regionCity: '광주', regionDetail: '서구', industry: 'KARAOKE', description: '상무지구 유명 노래방\n\n✅ 시급 12,000~20,000원\n✅ 편한 분위기\n✅ 즉시 출근', keywords: ['초보 가능', '즉시 출근'], benefits: ['노 압박', '자유 출퇴근'] },
    { title: '대전 둔산동 노래방 모집', salaryType: 'HOURLY', salaryMin: 13000, salaryMax: 22000, employmentType: 'EMPLOYMENT', regionCity: '대전', regionDetail: '서구', industry: 'KARAOKE', description: '둔산동 최고 인기 노래방\n\n✅ 시급 13,000~22,000원\n✅ 주야간 모두 모집\n✅ 보장 카운트', keywords: ['초보 가능', '주말 가능', '평일 가능'], benefits: ['보장 카운트', '식사 제공'] },

    // MASSAGE - 서울
    { title: '강남 럭셔리 스파 테라피스트 모집', salaryType: 'HOURLY', salaryMin: 18000, salaryMax: 30000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'MASSAGE', description: '강남 최고급 럭셔리 스파\n\n💵 시급 18,000~30,000원\n✅ 마사지 교육 제공\n✅ 깨끗한 시설\n✅ VIP 손님', keywords: ['초보 가능', 'VIP 우대'], benefits: ['자유 출퇴근', '노 압박', '교통비 지원'] },
    { title: '홍대 웰니스 센터 직원 모집', salaryType: 'MONTHLY', salaryMin: 2200000, salaryMax: 3500000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '마포구', industry: 'MASSAGE', description: '홍대 힐링 웰니스 센터\n\n💰 월급 220~350만원\n✅ 교육 후 근무\n✅ 정규직 전환 가능\n✅ 4대보험', keywords: ['초보 가능', '평일 가능'], benefits: ['식사 제공', '자유 출퇴근', '교통비 지원'] },
    { title: '강서 출장 마사지 매니저 (高수익)', salaryType: 'HOURLY', salaryMin: 20000, salaryMax: 40000, employmentType: 'CONTRACT', regionCity: '서울', regionDetail: '강서구', industry: 'MASSAGE', description: '출장 마사지 서비스\n\n💰 시급 20,000~40,000원\n✅ 자유로운 스케줄\n✅ 안전한 VIP 고객\n✅ 교통비 지원', keywords: ['경력자 우대', '주말 가능', '유연근무'], benefits: ['팁 포함', '고수익', '자유 출퇴근'] },
    { title: '잠실 프리미엄 스파 신규 채용', salaryType: 'MONTHLY', salaryMin: 2500000, salaryMax: 4000000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '송파구', industry: 'MASSAGE', description: '잠실 롯데타워 인근 프리미엄 스파\n\n💰 월급 250~400만원\n✅ 4대보험\n✅ 정규직\n✅ 경력 우대', keywords: ['경력자 우대', '평일 가능'], benefits: ['식사 제공', '교통비 지원', '고수익'] },
    { title: '종로 힐링 마사지 샵 모집', salaryType: 'HOURLY', salaryMin: 15000, salaryMax: 25000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '종로구', industry: 'MASSAGE', description: '종로 전통 힐링 마사지 샵\n\n💵 시급 15,000~25,000원\n✅ 교육 제공\n✅ 편안한 분위기', keywords: ['초보 가능', '즉시 출근'], benefits: ['자유 출퇴근', '노 압박'] },
    { title: '강남 아로마 테라피 전문 모집', salaryType: 'HOURLY', salaryMin: 22000, salaryMax: 38000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'MASSAGE', description: '아로마 전문 테라피 센터\n\n💰 시급 22,000~38,000원\n✅ 자격증 우대\n✅ 경력자 환영', keywords: ['경력자 우대', 'VIP 우대'], benefits: ['팁 포함', '고수익', '교통비 지원'] },

    // MASSAGE - 지방/특수
    { title: '제주 리조트 스파 직원 모집 🌴', salaryType: 'MONTHLY', salaryMin: 2800000, salaryMax: 4500000, employmentType: 'EMPLOYMENT', regionCity: '제주', regionDetail: '제주시', industry: 'MASSAGE', description: '아름다운 제주 리조트 스파\n\n💰 월급 280~450만원\n✅ 숙소 제공\n✅ 항공권 지원\n✅ 리조트 복지', keywords: ['초보 가능', '평일 가능', '주말 가능'], benefits: ['숙소 제공', '식사 제공', '교통비 지원'] },
    { title: '부산 해운대 스파 테라피스트', salaryType: 'MONTHLY', salaryMin: 2500000, salaryMax: 4000000, employmentType: 'EMPLOYMENT', regionCity: '부산', regionDetail: '해운대구', industry: 'MASSAGE', description: '해운대 5성급 호텔 스파\n\n💰 월급 250~400만원\n✅ 숙박 제공\n✅ 호텔 복지\n✅ 경력 우대', keywords: ['경력자 우대', '평일 가능'], benefits: ['숙소 제공', '고수익', '식사 제공'] },
    { title: '대구 수성구 스파 신규 오픈', salaryType: 'HOURLY', salaryMin: 14000, salaryMax: 24000, employmentType: 'EMPLOYMENT', regionCity: '대구', regionDetail: '수성구', industry: 'MASSAGE', description: '수성구 신규 오픈 스파\n\n🎉 오픈 기념 특별 모집\n✅ 교육 후 근무\n✅ 즉시 출근', keywords: ['초보 가능', '즉시 출근'], benefits: ['노 압박', '자유 출퇴근'] },
    { title: '인천 송도 웰니스 센터 모집', salaryType: 'MONTHLY', salaryMin: 2200000, salaryMax: 3500000, employmentType: 'EMPLOYMENT', regionCity: '인천', regionDetail: '연수구', industry: 'MASSAGE', description: '송도 국제도시 웰니스 센터\n\n💰 월급 220~350만원\n✅ 안정적 수입\n✅ 4대보험\n✅ 교육 지원', keywords: ['초보 가능', '평일 가능'], benefits: ['교통비 지원', '식사 제공'] },

    // OTHER
    { title: '강남 엔터테인먼트 바 스태프 모집', salaryType: 'HOURLY', salaryMin: 15000, salaryMax: 28000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'OTHER', description: '강남 유명 엔터테인먼트 바\n\n💵 시급 15,000~28,000원\n✅ 음료 서비스 교육\n✅ 팁 수입', keywords: ['초보 가능', '주말 가능'], benefits: ['팁 포함', '식사 제공'] },
    { title: '홍대 소셜 바 도우미 모집', salaryType: 'HOURLY', salaryMin: 14000, salaryMax: 25000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '마포구', industry: 'OTHER', description: '홍대 인기 소셜 바\n\n✅ 시급 14,000~25,000원\n✅ 자유로운 분위기\n✅ 외국인 손님', keywords: ['초보 가능', '유연근무'], benefits: ['팁 포함', '자유 출퇴근'] },
    { title: '이태원 루프탑 바 스태프', salaryType: 'HOURLY', salaryMin: 16000, salaryMax: 30000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '용산구', industry: 'OTHER', description: '이태원 루프탑 바\n\n💵 시급 16,000~30,000원\n✅ 시티뷰 맛집\n✅ 분위기 좋음', keywords: ['경력자 우대', '주말 가능'], benefits: ['팁 포함', '고수익'] },
    { title: '강남 비즈니스 클럽 스태프 급구', salaryType: 'HOURLY', salaryMin: 18000, salaryMax: 32000, employmentType: 'EMPLOYMENT', regionCity: '서울', regionDetail: '강남구', industry: 'OTHER', description: '강남 비즈니스 클럽\n\n✅ 시급 18,000~32,000원\n✅ 비즈니스 손님 다수\n✅ 고급스러운 환경', keywords: ['경력자 우대', 'VIP 우대'], benefits: ['팁 포함', '보장 카운트', '고수익'] },
    { title: '부산 광안리 바 도우미 모집', salaryType: 'HOURLY', salaryMin: 14000, salaryMax: 24000, employmentType: 'EMPLOYMENT', regionCity: '부산', regionDetail: '수영구', industry: 'OTHER', description: '광안리 바다 뷰 바\n\n✅ 시급 14,000~24,000원\n✅ 경치 좋은 근무 환경\n✅ 숙소 알선 가능', keywords: ['초보 가능', '주말 가능'], benefits: ['숙소 제공', '팁 포함'] },
    { title: '제주 바 & 라운지 스태프 모집', salaryType: 'MONTHLY', salaryMin: 2000000, salaryMax: 3200000, employmentType: 'EMPLOYMENT', regionCity: '제주', regionDetail: '서귀포시', industry: 'OTHER', description: '제주 서귀포 바 & 라운지\n\n💰 월급 200~320만원\n✅ 숙소 제공\n✅ 관광 명소 인근', keywords: ['초보 가능', '유연근무'], benefits: ['숙소 제공', '식사 제공'] },
  ];

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  let totalJobs = 0;

  for (let bi = 0; bi < BUSINESSES.length; bi++) {
    const biz = BUSINESSES[bi];

    const user = await prisma.user.upsert({
      where: { email: biz.email },
      update: {},
      create: { email: biz.email, passwordHash: bHash, role: 'BUSINESS' },
    });

    const profile = await prisma.businessProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        phone: biz.phone,
        emailId: biz.email.split('@')[0],
        emailDomain: biz.email.split('@')[1],
        kakaoId: biz.kakao,
        lineId: '', wechatId: '', telegramId: '',
        industry: biz.industry,
        businessName: biz.name,
        level: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'][bi % 4],
        totalCharged: (bi + 1) * 300000,
      },
    });

    await prisma.creditBalance.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, amount: 3000 + bi * 500 },
    });

    // Assign 8 jobs per business (rotating from pool)
    const jobsPerBiz = 8;
    for (let ji = 0; ji < jobsPerBiz; ji++) {
      const job = JOB_POOL[(bi * 7 + ji) % JOB_POOL.length];
      const isJumped = Math.random() > 0.7;
      const created = await prisma.jobPost.create({
        data: {
          businessProfileId: profile.id,
          title: job.title,
          salaryType: job.salaryType,
          salaryMin: job.salaryMin ?? null,
          salaryMax: job.salaryMax ?? null,
          employmentType: job.employmentType,
          regionCity: job.regionCity,
          regionDetail: job.regionDetail,
          industry: job.industry,
          description: job.description,
          status: 'APPROVED',
          expiresAt,
          jumpedAt: isJumped ? new Date(Date.now() - Math.random() * 3600000) : null,
          viewCount: Math.floor(Math.random() * 500) + 30,
          applicationCount: Math.floor(Math.random() * 25),
        },
      });

      for (const kwName of job.keywords) {
        if (kwMap[kwName]) {
          await prisma.jobPostKeyword.create({
            data: { jobPostId: created.id, keywordId: kwMap[kwName] },
          }).catch(() => {});
        }
      }
      for (const kwName of job.benefits) {
        if (kwMap[kwName]) {
          await prisma.jobPostBenefit.create({
            data: { jobPostId: created.id, keywordId: kwMap[kwName] },
          }).catch(() => {});
        }
      }
      totalJobs++;
    }
    console.log(`  ✔ ${biz.name} — ${jobsPerBiz}개 공고`);
  }

  // Sample notices
  await (prisma as any).notice.createMany({
    data: [
      { title: '포켓알바 서비스 오픈 안내', content: '안녕하세요. 포켓알바 서비스가 정식 오픈하였습니다.\n\n더 편리하고 안전한 구인구직 서비스를 위해 최선을 다하겠습니다.\n\n감사합니다.', isPinned: true },
      { title: '공고 등록 가이드라인 업데이트', content: '공고 등록 시 아래 사항을 반드시 준수해주세요.\n\n1. 정확한 급여 정보 기재\n2. 실제 업체 정보 입력\n3. 허위 공고 등록 시 서비스 이용 제한', isPinned: false },
      { title: '크레딧 충전 이벤트 안내', content: '🎉 신규 가입 이벤트!\n\n이번 달 첫 충전 시 10% 보너스 크레딧을 드립니다.\n\n기간: 이달 말까지\n대상: 신규 사업자 회원', isPinned: false },
    ],
    skipDuplicates: true,
  }).catch(() => {});

  console.log(`\n✅ Seed complete! 총 ${totalJobs}개 공고 생성`);
  console.log(`관리자: admin@pocketrecruit.com / ${process.env.SEED_ADMIN_PASSWORD ? '(SEED_ADMIN_PASSWORD)' : adminPassword} (새로 만든 경우에만 적용)`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
