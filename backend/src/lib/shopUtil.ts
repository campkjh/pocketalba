// 샵 공통: JSON 칸 풀기·거리·영업중·확정률·예약 가능 시간
import type { Shop, ShopCourse } from '@prisma/client';

export const CATEGORIES = ['스웨디시', '아로마', '타이', '건식/스포츠', '한국마사지', '중국마사지', '커플관리', '1인샵', '풋케어', '왁싱제모', '스포츠', '뷰티/에스테틱'];
export const THERAPISTS = ['한국', '중국', '태국', '베트남'];
export const FACILITIES = ['주차가능', '샤워가능', '커플실', '단체예약', '수면가능', '24시간'];
export const EVENT_TAGS = ['첫방문', '앱할인', '단체할인', '코스할인', '후기할인'];
export const REVIEW_KEYWORDS = [
  '👥 단체로 가기 좋아요', '🚿 샤워 가능해요', '💑 커플로 가기 좋아요', '🅿️ 주차가 편해요', '👔 전문적이에요',
  '😊 친절해요', '🧖 분위기가 편안해요', '💆 마사지가 시원해요', '🔁 재방문 할래요', '✨ 매장이 청결해요',
  '🛋️ 시설이 좋아요', '🔍 관리가 꼼꼼해요', '🎯 맞춤케어 가능해요',
];
export const REGIONS = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];

export function parseList(v: string | null | undefined): string[] {
  if (!v) return [];
  try {
    const a = JSON.parse(v);
    return Array.isArray(a) ? a.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** 문자열 목록 입력 정리 (허용 목록이 있으면 그 안의 값만) */
export function cleanList(v: unknown, allowed?: string[], max = 20, maxLen = 60): string[] {
  const arr = Array.isArray(v) ? v : typeof v === 'string' ? parseList(v) : [];
  const out = arr
    .filter((x): x is string => typeof x === 'string')
    .map(x => x.trim())
    .filter(x => x && x.length <= maxLen && (!allowed || allowed.includes(x)));
  return [...new Set(out)].slice(0, max);
}

export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

const KST = 9 * 3600 * 1000;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
export const validHHMM = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** 지금 영업 중인지 (자정 넘겨 닫는 샵 포함) */
export function isOpenNow(shop: Pick<Shop, 'openTime' | 'closeTime' | 'is24h'>, nowMs = Date.now()) {
  if (shop.is24h) return true;
  const k = new Date(nowMs + KST);
  const now = k.getUTCHours() * 60 + k.getUTCMinutes();
  const o = toMin(shop.openTime);
  const c = toMin(shop.closeTime);
  if (o === c) return true;
  return o < c ? now >= o && now < c : now >= o || now < c;
}

/** 'YYYY-MM-DD' + 'HH:MM' (KST) → Date */
export function kstDate(date: string, time: string) {
  return new Date(`${date}T${time}:00+09:00`);
}

export function kstToday(nowMs = Date.now()) {
  return new Date(nowMs + KST).toISOString().slice(0, 10);
}

function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * 영업일 date 의 30분 단위 예약 가능 시각.
 * 자정 넘어가는 시각은 nextDay=true (실제 날짜는 다음날). 지금+30분 이전은 뺌.
 */
export function slotsFor(shop: Pick<Shop, 'openTime' | 'closeTime' | 'is24h'>, date: string, nowMs = Date.now()) {
  const o = shop.is24h ? 0 : toMin(shop.openTime);
  let c = shop.is24h ? 24 * 60 : toMin(shop.closeTime);
  if (c <= o) c += 24 * 60;
  const out: { time: string; nextDay: boolean; date: string }[] = [];
  // 마지막 손님은 닫기 1시간 전까지
  for (let m = Math.ceil(o / 30) * 30; m <= c - 60; m += 30) {
    const nextDay = m >= 24 * 60;
    const mm = m % (24 * 60);
    const time = `${String(Math.floor(mm / 60)).padStart(2, '0')}:${String(mm % 60).padStart(2, '0')}`;
    const realDate = nextDay ? addDays(date, 1) : date;
    if (kstDate(realDate, time).getTime() < nowMs + 30 * 60000) continue;
    out.push({ time, nextDay, date: realDate });
  }
  return out;
}

/** 오늘·내일 영업일 (새벽 영업 중이면 '오늘'은 어제 영업일부터) */
export function bookableDates(nowMs = Date.now()) {
  const today = kstToday(nowMs);
  return [addDays(today, -1), today, addDays(today, 1)];
}

type ShopWithCourses = Shop & { courses?: ShopCourse[] };

/** 목록 카드용 */
export function shopCard(s: ShopWithCourses, here?: { lat: number; lng: number } | null) {
  const courses = (s.courses ?? []).filter(c => c.isActive);
  // 카드 가격 = 60분 이상 본 코스 중 가장 싼 것 (추가 관리 30분 같은 건 빼고)
  const main = courses.filter(c => c.minutes >= 60);
  const cheapest = (main.length ? main : courses).reduce<ShopCourse | null>((a, c) => (!a || c.salePrice < a.salePrice ? c : a), null);
  const rating = s.reviewCount ? Math.round((s.ratingSum / s.reviewCount) * 10) / 10 : 0;
  const discountPct = cheapest && cheapest.price > cheapest.salePrice ? Math.round((1 - cheapest.salePrice / cheapest.price) * 100) : 0;
  const appPrice = cheapest && s.appDiscountPct > 0 ? Math.round((cheapest.salePrice * (100 - s.appDiscountPct)) / 100 / 100) * 100 : null;
  return {
    id: s.id,
    name: s.name,
    region: s.region,
    district: s.district,
    area: s.area,
    station: s.station,
    lat: s.lat,
    lng: s.lng,
    mainType: s.mainType,
    therapist: s.therapist,
    categories: parseList(s.categories),
    eventTags: parseList(s.eventTags),
    facilities: parseList(s.facilities),
    phone: s.phone,
    image: parseList(s.images)[0] ?? null,
    isPremium: s.isPremium,
    rating,
    reviewCount: s.reviewCount,
    price: cheapest?.price ?? null,
    salePrice: cheapest?.salePrice ?? null,
    discountPct,
    appDiscountPct: s.appDiscountPct,
    appPrice,
    confirmRate: s.decidedCount >= 3 ? Math.round((s.confirmCount / s.decidedCount) * 100) : null,
    openTime: s.openTime,
    closeTime: s.closeTime,
    is24h: s.is24h,
    isOpen: isOpenNow(s),
    distance: here ? distanceM(here.lat, here.lng, s.lat, s.lng) : null,
    viewCount: s.viewCount,
  };
}

export type ShopCardData = ReturnType<typeof shopCard>;

export function parseHere(q: { lat?: unknown; lng?: unknown }) {
  const lat = parseFloat(String(q.lat ?? ''));
  const lng = parseFloat(String(q.lng ?? ''));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

export function randomCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function normalizePhone(v: unknown): string | null {
  const d = String(v ?? '').replace(/\D/g, '');
  return /^01[016789]\d{7,8}$/.test(d) ? d : null;
}
