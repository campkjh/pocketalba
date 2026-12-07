// 지역·업종·급여 표시 공통 (지역 페이지·상세·서랍 메뉴가 같이 씀)

export const REGIONS = [
  { slug: 'seoul', name: '서울' },
  { slug: 'gyeonggi', name: '경기' },
  { slug: 'incheon', name: '인천' },
  { slug: 'busan', name: '부산' },
  { slug: 'daegu', name: '대구' },
  { slug: 'daejeon', name: '대전' },
  { slug: 'gwangju', name: '광주' },
  { slug: 'ulsan', name: '울산' },
  { slug: 'gangwon', name: '강원' },
  { slug: 'chungcheong', name: '충청' },
  { slug: 'jeolla', name: '전라' },
  { slug: 'gyeongsang', name: '경상' },
  { slug: 'jeju', name: '제주' },
] as const;

// 공고의 regionCity 는 자유 입력('수원' 등)이라 경기 같은 넓은 지역은 도시 이름도 같이 묶음
export const REGION_ALIASES: Record<string, string[]> = {
  경기: ['경기', '수원', '성남', '분당', '용인', '고양', '일산', '부천', '안양', '화성', '평택', '의정부', '김포', '파주', '시흥', '안산', '광명', '하남', '남양주'],
  충청: ['충청', '충북', '충남', '청주', '천안', '아산', '세종'],
  전라: ['전라', '전북', '전남', '전주', '익산', '군산', '여수', '순천', '목포'],
  경상: ['경상', '경북', '경남', '포항', '구미', '경주', '창원', '김해', '진주', '양산'],
  강원: ['강원', '춘천', '원주', '강릉', '속초'],
};

export function regionBySlug(slug?: string) {
  return REGIONS.find(r => r.slug === slug) ?? null;
}

/** 지역 이름 → 그 지역에 들어가는 regionCity 값들 */
export function regionCities(name: string): string[] {
  return REGION_ALIASES[name] ?? [name];
}

export const INDUSTRIES: { value: string; label: string }[] = [
  { value: '', label: '전체' },
  { value: 'ROOM_SALON', label: '룸싸롱' },
  { value: 'KARAOKE', label: '노래주점' },
  { value: 'TEN5', label: '텐쩜오' },
  { value: 'BAR', label: '바' },
  { value: 'MASSAGE', label: '마사지' },
  { value: 'HOST', label: '호스트' },
  { value: 'OTHER', label: '기타' },
];

export const INDUSTRY_LABEL: Record<string, string> = Object.fromEntries(
  INDUSTRIES.filter(i => i.value).map(i => [i.value, i.label]),
);

const SAL_TYPE: Record<string, string> = {
  HOURLY: '시급', DAILY: '일급', MONTHLY: '월급', NEGOTIABLE: '협의', SHORT_TERM: '단기',
};

export const EMPLOYMENT_LABEL: Record<string, string> = {
  EMPLOYMENT: '정규직', DISPATCH: '파견', CONTRACT: '계약직', DELEGATION: '위임',
};

function won(n: number) {
  return `${n.toLocaleString()}원`;
}

/** "시급 16,000원 ~ 28,000원" */
export function formatSalary(j: { salaryType: string; salaryMin?: number | null; salaryMax?: number | null }) {
  const t = SAL_TYPE[j.salaryType] ?? '';
  if (j.salaryMin && j.salaryMax) return { type: t, amount: `${j.salaryMin.toLocaleString()}~${won(j.salaryMax)}` };
  if (j.salaryMin) return { type: t, amount: `${won(j.salaryMin)} ~` };
  if (j.salaryMax) return { type: t, amount: `~ ${won(j.salaryMax)}` };
  return { type: t, amount: '' };
}

export function telHref(phone?: string | null) {
  return phone ? `tel:${phone.replace(/[^0-9+]/g, '')}` : undefined;
}

export function smsHref(phone?: string | null) {
  return phone ? `sms:${phone.replace(/[^0-9+]/g, '')}` : undefined;
}

export interface JobCardData {
  id: string;
  title: string;
  industry: string;
  salaryType: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  regionCity: string;
  regionDetail?: string | null;
  mainImage?: string | null;
  jumpedAt?: string | null;
  viewCount?: number;
  createdAt?: string;
  businessProfile?: { businessName?: string | null; contactNumber?: string | null } | null;
  _count?: { scraps: number; comments: number };
}
