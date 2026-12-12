// 지도: 네이버 지도(VITE_NAVER_MAP_CLIENT_ID 있을 때) → 인증 실패·키 없음이면 OpenStreetMap(Leaflet)로 대신
// 가격 말풍선 핀·내 위치·보이는 범위 변경 알림을 두 엔진에서 같게 맞춤
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MapPin {
  id: string;
  lat: number;
  lng: number;
  name: string;
  price?: number | null;
  therapist?: string;
  img?: string | null; // 업장 프로필 사진(있으면 이름 옆)
  closed?: boolean; // 지금 영업 전·끝 → 불 꺼진 듯 흐리게
  sub?: string | null; // 이름 아래 작은 글(예: 내 위치에서 거리)
}

interface Props {
  center: { lat: number; lng: number };
  zoom?: number;
  pins?: MapPin[];
  selectedId?: string | null;
  me?: { lat: number; lng: number } | null;
  onSelect?: (id: string) => void;
  onBounds?: (b: { s: number; w: number; n: number; e: number; lat: number; lng: number }) => void;
  onClickMap?: (p: { lat: number; lng: number }) => void; // 사장님 위치 찍기
  single?: boolean; // 상세 화면 한 곳 표시
  className?: string;
  recenterKey?: number; // 바뀌면 center 로 다시 이동
}

const RAW_NAVER_ID = (import.meta.env.VITE_NAVER_MAP_CLIENT_ID as string | undefined)?.trim();
// 자리표시 값(YOUR_…)이면 키 없는 것으로
const NAVER_ID = RAW_NAVER_ID && !/^YOUR_|^xxx|^changeme/i.test(RAW_NAVER_ID) ? RAW_NAVER_ID : undefined;
const NAVER_FAIL = 'pa-naver-fail';
const TH_COLOR: Record<string, string> = { 한국: '#2F6FED', 중국: '#E5484D', 태국: '#7C3AED', 베트남: '#F59E0B' };
const TH_CH: Record<string, string> = { 한국: '한', 중국: '중', 태국: '태', 베트남: '베' };

function esc(s: string) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

function pinHtml(p: MapPin, selected: boolean, single?: boolean) {
  if (single) {
    return `<div class="pa-pin-single"><svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 43s15-14 15-26A15 15 0 0 0 2 17c0 12 15 26 15 26z" fill="#D9343F"/><circle cx="17" cy="17" r="6" fill="#fff"/></svg></div>`;
  }
  const c = TH_COLOR[p.therapist ?? ''] ?? '#6B7280';
  const ch = TH_CH[p.therapist ?? ''] ?? '·';
  const price = p.price ? `${p.price.toLocaleString()}원` : '';
  // 업장 사진이 있으면 앞 동그라미 안을 사진으로 채움
  const dot = p.img ? `<span class="pa-pin-dot pa-pin-photo"><img src="${esc(p.img)}" alt="" /></span>` : `<span class="pa-pin-dot" style="background:${c}">${ch}</span>`;
  return `<div class="pa-pin${selected ? ' is-on' : ''}${p.closed ? ' is-closed' : ''}">${dot}<span class="pa-pin-body"><b>${esc(p.name)}</b>${price ? `<em>${price}</em>` : p.sub ? `<em>${esc(p.sub)}</em>` : ''}</span></div>`;
}

const ME_HTML = '<div class="pa-me"><span></span><i class="pa-me-label">내 위치</i></div>';

let naverLoading: Promise<boolean> | null = null;
function loadNaver(): Promise<boolean> {
  if (!NAVER_ID) return Promise.resolve(false);
  if ((window as any).__paNaverFail) return Promise.resolve(false);
  if ((window as any).naver?.maps) return Promise.resolve(true);
  if (naverLoading) return naverLoading;
  naverLoading = new Promise(resolve => {
    (window as any).navermap_authFailure = () => { (window as any).__paNaverFail = true; window.dispatchEvent(new Event(NAVER_FAIL)); resolve(false); };
    const s = document.createElement('script');
    s.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(NAVER_ID)}`;
    s.async = true;
    s.onload = () => setTimeout(() => resolve(!(window as any).__paNaverFail && !!(window as any).naver?.maps), 300);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
  return naverLoading;
}

// 지도 쪽 오류가 화면 전체를 죽이지 않게
class MapBoundary extends Component<{ className?: string; children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch(e: unknown) { console.warn('[map]', e); }
  render() {
    if (this.state.err) return <div className={`bg-[#EEF0F3] flex items-center justify-center text-[13px] text-[#8B8F98] ${this.props.className ?? ''}`}>지도를 불러오지 못했어요</div>;
    return this.props.children;
  }
}

export default function ShopMap(props: Props) {
  return <MapBoundary className={props.className}><ShopMapInner {...props} /></MapBoundary>;
}

function ShopMapInner(props: Props) {
  const [engine, setEngine] = useState<'naver' | 'leaflet' | null>(null);
  useEffect(() => {
    let alive = true;
    loadNaver().then(ok => { if (alive) setEngine(ok ? 'naver' : 'leaflet'); });
    // 인증 실패가 늦게 와도(지도 띄운 뒤) 바로 OSM으로 바꿈
    const fail = () => setEngine('leaflet');
    window.addEventListener(NAVER_FAIL, fail);
    return () => { alive = false; window.removeEventListener(NAVER_FAIL, fail); };
  }, []);
  if (!engine) return <div className={`bg-[#EEF0F3] ${props.className ?? ''}`} />;
  return engine === 'naver' ? <NaverEngine {...props} /> : <LeafletEngine {...props} />;
}

function NaverEngine({ center, zoom = 15, pins = [], selectedId, me, onSelect, onBounds, onClickMap, single, className, recenterKey }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const meMarker = useRef<any>(null);
  const cb = useRef({ onSelect, onBounds, onClickMap });
  cb.current = { onSelect, onBounds, onClickMap };

  useEffect(() => {
    const N = (window as any).naver.maps;
    map.current = new N.Map(el.current, {
      center: new N.LatLng(center.lat, center.lng), zoom, scaleControl: false, mapDataControl: false,
      logoControlOptions: { position: N.Position.BOTTOM_LEFT },
    });
    const fire = () => {
      if (!map.current) return;
      const b = map.current.getBounds();
      const c = map.current.getCenter();
      cb.current.onBounds?.({ s: b.getMin().y, w: b.getMin().x, n: b.getMax().y, e: b.getMax().x, lat: c.y, lng: c.x });
    };
    N.Event.addListener(map.current, 'idle', fire);
    N.Event.once(map.current, 'init', fire);
    const t0 = window.setTimeout(fire, 300); // 첫 idle 이 리스너보다 먼저 지나가는 경우
    N.Event.addListener(map.current, 'click', (e: any) => cb.current.onClickMap?.({ lat: e.coord.y, lng: e.coord.x }));
    return () => {
      // 인증 실패 뒤 destroy 는 네이버 쪽에서 오류를 던짐 → 앱 전체가 죽지 않게
      window.clearTimeout(t0);
      try { map.current?.destroy(); } catch { /* 무시 */ }
      map.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const N = (window as any).naver.maps;
    map.current?.setCenter(new N.LatLng(center.lat, center.lng));
  }, [recenterKey, single ? center.lat : 0, single ? center.lng : 0]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const N = (window as any).naver.maps;
    markers.current.forEach(m => { try { m.setMap(null); } catch { /* 무시 */ } });
    markers.current = pins.map(p => {
      const m = new N.Marker({
        position: new N.LatLng(p.lat, p.lng), map: map.current, zIndex: p.id === selectedId ? 100 : 1,
        icon: { content: pinHtml(p, p.id === selectedId, single), anchor: single ? new N.Point(17, 44) : new N.Point(14, 14) },
      });
      N.Event.addListener(m, 'click', () => cb.current.onSelect?.(p.id));
      return m;
    });
  }, [pins, selectedId, single]);

  useEffect(() => {
    const N = (window as any).naver.maps;
    try { meMarker.current?.setMap(null); } catch { /* 무시 */ }
    if (me) meMarker.current = new N.Marker({ position: new N.LatLng(me.lat, me.lng), map: map.current, icon: { content: ME_HTML, anchor: new N.Point(11, 11) }, zIndex: 200 });
  }, [me?.lat, me?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // 네이버가 칸에 position:relative 를 박아서 바깥 칸이 크기를 잡고 안쪽은 꽉 채움
  return <div className={className}><div ref={el} style={{ width: '100%', height: '100%' }} /></div>;
}

function LeafletEngine({ center, zoom = 15, pins = [], selectedId, me, onSelect, onBounds, onClickMap, single, className, recenterKey }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const layer = useRef<any>(null);
  const meLayer = useRef<any>(null);
  const L = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef({ onSelect, onBounds, onClickMap });
  cb.current = { onSelect, onBounds, onClickMap };

  useEffect(() => {
    let dead = false;
    let mine: any = null;
    import('leaflet').then(mod => {
      if (dead || !el.current) return;
      const Lf = (mod as any).default ?? mod;
      L.current = Lf;
      // 같은 칸에 남은 지도(빠른 재마운트·HMR)가 있으면 떼고 새로
      if ((el.current as any)._leaflet_id) { el.current.innerHTML = ''; (el.current as any)._leaflet_id = undefined; }
      mine = Lf.map(el.current, { zoomControl: false, attributionControl: true }).setView([center.lat, center.lng], zoom);
      map.current = mine;
      Lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '© OpenStreetMap',
      }).addTo(map.current);
      layer.current = Lf.layerGroup().addTo(map.current);
      const fire = () => {
        if (dead || map.current !== mine) return;
        const b = mine.getBounds();
        const c = mine.getCenter();
        cb.current.onBounds?.({ s: b.getSouth(), w: b.getWest(), n: b.getNorth(), e: b.getEast(), lat: c.lat, lng: c.lng });
      };
      map.current.on('moveend', fire);
      map.current.on('click', (e: any) => cb.current.onClickMap?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
      setReady(true);
      setTimeout(fire, 50);
    });
    return () => {
      dead = true;
      if (mine) { try { mine.off(); mine.remove(); } catch { /* 이미 떨어진 지도 */ } }
      if (map.current === mine) { map.current = null; layer.current = null; meLayer.current = null; }
      setReady(false);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ready && map.current) map.current.setView([center.lat, center.lng], map.current.getZoom());
  }, [ready, recenterKey, single ? center.lat : 0, single ? center.lng : 0]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || !layer.current) return;
    const Lf = L.current;
    layer.current.clearLayers();
    for (const p of pins) {
      const icon = Lf.divIcon({ html: pinHtml(p, p.id === selectedId, single), className: 'pa-pin-wrap', iconSize: null, iconAnchor: single ? [17, 44] : [14, 14] });
      const m = Lf.marker([p.lat, p.lng], { icon, zIndexOffset: p.id === selectedId ? 1000 : 0 }).addTo(layer.current);
      m.on('click', () => cb.current.onSelect?.(p.id));
    }
  }, [ready, pins, selectedId, single]);

  useEffect(() => {
    if (!ready || !map.current) return;
    meLayer.current?.remove();
    if (me) meLayer.current = L.current.marker([me.lat, me.lng], { icon: L.current.divIcon({ html: ME_HTML, className: 'pa-pin-wrap', iconSize: null, iconAnchor: [11, 11] }), zIndexOffset: 2000 }).addTo(map.current);
  }, [ready, me?.lat, me?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={el} className={className} />;
}

/** 네이버 지도 앱/웹 길찾기 링크 */
export function naverMapLink(name: string, lat: number, lng: number) {
  return `https://map.naver.com/p/search/${encodeURIComponent(name)}?c=${lng},${lat},16,0,0,0,dh`;
}
export function kakaoMapLink(name: string, lat: number, lng: number) {
  return `https://map.kakao.com/link/to/${encodeURIComponent(name)},${lat},${lng}`;
}
