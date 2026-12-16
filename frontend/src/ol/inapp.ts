// 원라인 앱 안에서 열렸을 때(261216 사장 "밤의천하 네비게이션 네이티브로") — 아래 탭은 앱이 그린다.
// 앱(원라인 iOS 159+ NativeInAppWeb)이 window.webkit.messageHandlers.onelineInApp 를 넣어 준다.
//  웹 → 앱  { tabs: [{ id, title, icon(SF Symbol), path }], active: id | null, show: 탭바 보일지, pill: [‹ 원라인] 알약 보일지 }  (주소가 바뀔 때마다)
//  앱 → 웹  window 'oneline:inapp-tab' { detail: { path } }  → 그 탭으로 이동(다시 불러오지 않음)
// 이 다리가 없으면(사파리·안드·옛 앱) 아무 일 없음 — 웹 탭바 그대로.
type Bridge = { postMessage: (m: unknown) => void };

function bridge(): Bridge | null {
  try {
    const h = (window as unknown as { webkit?: { messageHandlers?: Record<string, Bridge | undefined> } }).webkit?.messageHandlers?.onelineInApp;
    return h && typeof h.postMessage === 'function' ? h : null;
  } catch { return null; }
}

export const inOnelineApp = () => bridge() !== null;

export const OL_TABS = [
  { id: 'vip', title: 'ViP', icon: 'crown', path: '/' },
  { id: 'partners', title: '제휴업체', icon: 'square.stack.3d.up', path: '/partners' },
  { id: 'community', title: '커뮤니티', icon: 'bubble.left.and.bubble.right', path: '/community' },
  { id: 'my', title: '마이페이지', icon: 'person', path: '/my' },
];

export function tabOf(pathname: string): string | null {
  if (pathname === '/') return 'vip';
  for (const t of OL_TABS) if (t.path !== '/' && (pathname === t.path || pathname.startsWith(`${t.path}/`))) return t.id;
  return null;
}

export function postInAppTabs(pathname: string, show: boolean, pill: boolean) {
  try { bridge()?.postMessage({ tabs: OL_TABS, active: tabOf(pathname), show, pill }); } catch { /* 앱 아님 */ }
}

// 원라인 웹 판(안드·옛 iOS)은 iframe 으로 띄운다 — 자기 아래 막대 있는 상세 화면에선 [‹ 원라인] 알약을 내리라고 부모에게만 알림(원라인 주소일 때만 전달됨)
const OL_ORIGIN = 'https://onelinesolution.kr';
export const inOnelineFrame = () => { try { return window.parent !== window; } catch { return false; } };
export function postFrameTabs(show: boolean) {
  try { window.parent.postMessage({ type: 'oneline-inapp', show }, OL_ORIGIN); } catch { /* 부모 없음 */ }
}
