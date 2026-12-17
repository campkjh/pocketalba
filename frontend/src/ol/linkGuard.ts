// 원라인 라운지 마켓에서 열린 밤의천하 = 바깥으로 빠지는 링크 막기(261217 사장 "라운지에 있는 밤의 천하 밖으로 빠지는 링크 막아줘").
// 켜지는 때: 원라인 iOS 앱 화면(onelineInApp 다리) · 원라인 웹 판 iframe · ?ol= 표로 들어온 창(옛 앱 158 처럼 다리 없는 앱 화면도).
// 막음: 다른 사이트 주소(a 링크 · window.open) · 다른 앱 주소(kakaotalk: · intent: 같은 것) · 카카오 로그인.
// 그대로: 밤의천하 안 이동 · 전화(tel:)·문자(sms:). 새 창(_blank)인 밤의천하 주소는 그 자리에서 연다(새 창 = 앱 밖 브라우저).
import { inOnelineApp, inOnelineFrame } from './inapp';
import { toast } from '../lib/toast';

const FLAG = 'ol-inapp';
export const OUT_MSG = '원라인 안에서는 바깥 링크를 열 수 없어요';

let on = false;
export const linkGuardOn = () => on;

type Kind = 'same' | 'out' | 'ok';
function kindOf(href: string): Kind {
  let u: URL;
  try { u = new URL(href, window.location.href); } catch { return 'ok'; }
  const p = u.protocol;
  if (p === 'http:' || p === 'https:') return u.origin === window.location.origin ? 'same' : 'out';
  if (p === 'tel:' || p === 'sms:' || p === 'javascript:' || p === 'blob:' || p === 'data:' || p === 'about:') return 'ok';
  return 'out';
}

function block() { toast.info(OUT_MSG); }

function onClick(e: MouseEvent) {
  const el = e.target as Element | null;
  const a = el && typeof el.closest === 'function' ? (el.closest('a[href]') as HTMLAnchorElement | null) : null;
  if (!a) return;
  const raw = a.getAttribute('href') || '';
  if (!raw || raw.startsWith('#')) return;
  const k = kindOf(a.href);
  if (k === 'out') { e.preventDefault(); e.stopImmediatePropagation(); block(); return; }
  const t = (a.getAttribute('target') || '').toLowerCase();
  if (k === 'same' && t && t !== '_self') { e.preventDefault(); e.stopImmediatePropagation(); window.location.assign(a.href); }
}

export function installLinkGuard() {
  if (on || typeof window === 'undefined') return;
  let flagged = false;
  try {
    if (new URLSearchParams(window.location.search).has('ol')) sessionStorage.setItem(FLAG, '1');
    flagged = sessionStorage.getItem(FLAG) === '1';
  } catch { /* 저장소 막힘 */ }
  if (!flagged && !inOnelineApp() && !inOnelineFrame()) return;
  on = true;
  window.addEventListener('click', onClick, true);
  window.addEventListener('auxclick', onClick, true);
  const open = window.open.bind(window);
  window.open = ((url?: string | URL, target?: string, features?: string) => {
    const s = url == null ? '' : String(url);
    const k = s ? kindOf(s) : 'out';
    if (k === 'same') { window.location.assign(new URL(s, window.location.href).href); return null; }
    if (k === 'ok') return open(s, target, features);
    block();
    return null;
  }) as typeof window.open;
}
