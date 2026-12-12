// 샵 화면 공통: 타입·내 위치·고객 구분·최근 본 샵·표시 형식
import { useEffect, useState } from 'react';

export interface ShopCardData {
  id: string;
  name: string;
  region: string;
  district: string;
  area: string;
  station: string | null;
  lat: number;
  lng: number;
  mainType: string;
  therapist: string;
  categories: string[];
  eventTags: string[];
  facilities?: string[];
  phone?: string;
  image: string | null;
  isPremium: boolean;
  rating: number;
  reviewCount: number;
  price: number | null;
  salePrice: number | null;
  discountPct: number;
  appDiscountPct: number;
  appPrice: number | null;
  confirmRate: number | null;
  openTime: string;
  closeTime: string;
  is24h: boolean;
  isOpen: boolean;
  distance: number | null;
}

export interface Here { lat: number; lng: number; real: boolean }

const DEFAULT_HERE: Here = { lat: 37.4979, lng: 127.0276, real: false }; // 강남역

function safeGet(store: Storage, k: string) {
  try { return store.getItem(k); } catch { return null; }
}
function safeSet(store: Storage, k: string, v: string) {
  try { store.setItem(k, v); } catch { /* 사생활 모드 등 */ }
}

/** 내 위치: 세션에 기억, 없으면 브라우저에 물어봄. 거부·실패면 강남역 기준 */
export function useHere() {
  const [here, setHere] = useState<Here>(() => {
    const s = safeGet(sessionStorage, 'pa_here');
    if (s) { try { return JSON.parse(s) as Here; } catch { /* 무시 */ } }
    return DEFAULT_HERE;
  });
  const [asked, setAsked] = useState(() => !!safeGet(sessionStorage, 'pa_here'));
  const [denied, setDenied] = useState(false);

  function locate() {
    if (!navigator.geolocation) { setDenied(true); setAsked(true); return; }
    navigator.geolocation.getCurrentPosition(
      p => {
        const h = { lat: p.coords.latitude, lng: p.coords.longitude, real: true };
        safeSet(sessionStorage, 'pa_here', JSON.stringify(h));
        setHere(h);
        setAsked(true);
      },
      () => { setDenied(true); setAsked(true); safeSet(sessionStorage, 'pa_here', JSON.stringify(DEFAULT_HERE)); },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60000 },
    );
  }

  useEffect(() => { if (!asked) locate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { here, denied, locate };
}

/** 남성고객/여성고객 (헤더 오른쪽 드롭다운) */
export type Gender = 'MALE' | 'FEMALE';
export function useGender() {
  const [g, setG] = useState<Gender>(() => (safeGet(localStorage, 'pa_gender') === 'FEMALE' ? 'FEMALE' : 'MALE'));
  useEffect(() => {
    const on = () => setG(safeGet(localStorage, 'pa_gender') === 'FEMALE' ? 'FEMALE' : 'MALE');
    window.addEventListener('pa-gender', on);
    return () => window.removeEventListener('pa-gender', on);
  }, []);
  function change(v: Gender) {
    safeSet(localStorage, 'pa_gender', v);
    window.dispatchEvent(new Event('pa-gender'));
  }
  return [g, change] as const;
}

// 최근 본 샵 (기기에만)
export function pushRecent(id: string) {
  const list = getRecent().filter(x => x !== id);
  list.unshift(id);
  safeSet(localStorage, 'pa_recent', JSON.stringify(list.slice(0, 30)));
}
export function getRecent(): string[] {
  try { const v = JSON.parse(safeGet(localStorage, 'pa_recent') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}

// 최근 검색어
export function pushKeyword(q: string) {
  const list = getKeywords().filter(x => x !== q);
  list.unshift(q);
  safeSet(localStorage, 'pa_keywords', JSON.stringify(list.slice(0, 15)));
}
export function getKeywords(): string[] {
  try { const v = JSON.parse(safeGet(localStorage, 'pa_keywords') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function clearKeywords() { safeSet(localStorage, 'pa_keywords', '[]'); }

export const won = (n: number | null | undefined) => (n == null ? '' : `${n.toLocaleString()}원`);

export function distLabel(m: number | null | undefined) {
  if (m == null) return '';
  return m < 1000 ? `${m}m` : `${(m / 1000).toFixed(m < 10000 ? 2 : 1)}km`;
}

export function hoursLabel(s: { is24h: boolean; openTime: string; closeTime: string }) {
  return s.is24h ? '24시' : `${s.openTime}~${s.closeTime}`;
}

// 거리 글: 950m · 1.2km · 12km
export const fmtDist = (m: number | null | undefined) => (m == null ? '' : m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)}m` : m < 10000 ? `${(m / 1000).toFixed(1)}km` : `${Math.round(m / 1000)}km`);

export function hereQuery(here: Here, gender?: Gender) {
  const p = new URLSearchParams({ lat: String(here.lat), lng: String(here.lng) });
  if (gender) p.set('gender', gender);
  return p.toString();
}

export const THERAPIST_FILTERS = ['한국', '중국', '태국', '베트남'];
export const EVENT_FILTERS = ['첫방문', '앱할인', '단체할인', '코스할인', '후기할인'];
export const CATEGORY_LIST = ['스웨디시', '아로마', '타이', '건식/스포츠', '한국마사지', '중국마사지', '커플관리', '1인샵', '풋케어', '왁싱제모', '뷰티/에스테틱'];
export const REGION_LIST = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];

export const SORTS: { value: string; label: string }[] = [
  { value: 'recommend', label: '추천순' },
  { value: 'distance', label: '거리순' },
  { value: 'rating', label: '평점순' },
  { value: 'reviews', label: '후기많은순' },
  { value: 'priceLow', label: '낮은가격순' },
  { value: 'priceHigh', label: '높은가격순' },
];

/** 이벤트 태그 → 카드 위 띠 (색) */
export const TAG_STYLE: Record<string, { label: string; cls: string }> = {
  첫방문: { label: '첫방문 쿠폰', cls: 'bg-[#2F6FED]' },
  앱할인: { label: '앱예약 할인', cls: 'bg-[var(--pa-red)]' },
  단체할인: { label: '단체할인', cls: 'bg-[#0EA5A4]' },
  코스할인: { label: '샵이벤트', cls: 'bg-[#F08A24]' },
  후기할인: { label: '후기할인', cls: 'bg-[#7C3AED]' },
};
