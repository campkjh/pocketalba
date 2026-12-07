// 포켓알바 아이콘 세트 — 24 격자·둥근 선(1.8) 직접 그림. fill 버전은 탭바 선택 상태용
import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden {...rest}>
      {children}
    </svg>
  );
}

export const IconHome = (p: P) => <Svg {...p}><path d="M4 10.2 12 4l8 6.2V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5.2H5.5A1.5 1.5 0 0 1 4 19z" /></Svg>;
export const IconHomeFill = (p: P) => <Svg {...p}><path d="M4 10.2 12 4l8 6.2V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5.2H5.5A1.5 1.5 0 0 1 4 19z" fill="currentColor" /></Svg>;
export const IconCompass = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="m15.4 8.6-2 4.8-4.8 2 2-4.8z" /></Svg>;
export const IconCompassFill = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" fill="currentColor" /><path d="m15.4 8.6-2 4.8-4.8 2 2-4.8z" stroke="#fff" fill="#fff" /></Svg>;
export const IconSearch = (p: P) => <Svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Svg>;
export const IconSearchBold = (p: P) => <Svg strokeWidth={2.4} {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Svg>;
export const IconTalk = (p: P) => <Svg {...p}><path d="M5.5 5h13A1.5 1.5 0 0 1 20 6.5v8.5a1.5 1.5 0 0 1-1.5 1.5H11l-4.2 3.3v-3.3H5.5A1.5 1.5 0 0 1 4 15V6.5A1.5 1.5 0 0 1 5.5 5z" /><path d="M8.5 10.8h.01M12 10.8h.01M15.5 10.8h.01" strokeWidth={2.4} /></Svg>;
export const IconTalkFill = (p: P) => <Svg {...p}><path d="M5.5 5h13A1.5 1.5 0 0 1 20 6.5v8.5a1.5 1.5 0 0 1-1.5 1.5H11l-4.2 3.3v-3.3H5.5A1.5 1.5 0 0 1 4 15V6.5A1.5 1.5 0 0 1 5.5 5z" fill="currentColor" /><path d="M8.5 10.8h.01M12 10.8h.01M15.5 10.8h.01" stroke="#fff" strokeWidth={2.4} /></Svg>;
export const IconUser = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="10" r="2.8" /><path d="M6.6 18.1c1.2-2 3.1-3 5.4-3s4.2 1 5.4 3" /></Svg>;
export const IconUserFill = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" fill="currentColor" /><circle cx="12" cy="10" r="2.8" stroke="#fff" /><path d="M6.6 18.1c1.2-2 3.1-3 5.4-3s4.2 1 5.4 3" stroke="#fff" /></Svg>;
export const IconCoupon = (p: P) => <Svg {...p}><path d="M3.5 8a1.5 1.5 0 0 1 1.5-1.5h14A1.5 1.5 0 0 1 20.5 8v1.6a2.4 2.4 0 0 0 0 4.8V16a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 16v-1.6a2.4 2.4 0 0 0 0-4.8z" /><path d="M14.5 7v1.4M14.5 11.3v1.4M14.5 15.6V17" /></Svg>;
export const IconCalendarCheck = (p: P) => <Svg {...p}><rect x="4" y="5.5" width="16" height="14.5" rx="2" /><path d="M8 3.8v3.4M16 3.8v3.4M4 10h16M9 14.6l2 2 4-4" /></Svg>;
export const IconCalendar = (p: P) => <Svg {...p}><rect x="4" y="5.5" width="16" height="14.5" rx="2" /><path d="M8 3.8v3.4M16 3.8v3.4M4 10h16M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 16.8h.01M12 16.8h.01" /></Svg>;
export const IconStar = (p: P) => <Svg stroke="none" {...p}><path fill="currentColor" d="M12 3.6l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.3 7 19l1-5.6-4.1-3.9 5.6-.7z" /></Svg>;
export const IconHeart = (p: P) => <Svg {...p}><path d="M12 19.5s-7.5-4.4-7.5-10A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.5 2.3c0 5.6-7.5 10-7.5 10z" /></Svg>;
export const IconHeartFill = (p: P) => <Svg {...p}><path d="M12 19.5s-7.5-4.4-7.5-10A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.5 2.3c0 5.6-7.5 10-7.5 10z" fill="currentColor" /></Svg>;
export const IconPin = (p: P) => <Svg {...p}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></Svg>;
export const IconPhone = (p: P) => <Svg {...p}><path d="M6.6 3.9h2.6l1.4 3.8-1.9 1.3a10.5 10.5 0 0 0 6.3 6.3l1.3-1.9 3.8 1.4v2.6a1.9 1.9 0 0 1-2 1.9A15.8 15.8 0 0 1 4.6 5.9a1.9 1.9 0 0 1 2-2z" /></Svg>;
export const IconBolt = (p: P) => <Svg {...p}><path d="M13.2 3.5 5.8 13.2h5.6l-.8 7.3 7.6-9.8h-5.7z" /></Svg>;
export const IconClock = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></Svg>;
export const IconChevronLeft = (p: P) => <Svg strokeWidth={2.1} {...p}><path d="m15 4.5-7.5 7.5 7.5 7.5" /></Svg>;
export const IconChevronRight = (p: P) => <Svg strokeWidth={2} {...p}><path d="m9.5 5.5 6.5 6.5-6.5 6.5" /></Svg>;
export const IconChevronDown = (p: P) => <Svg strokeWidth={2} {...p}><path d="m6 9.5 6 6 6-6" /></Svg>;
export const IconClose = (p: P) => <Svg strokeWidth={2.1} {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
export const IconSliders = (p: P) => <Svg {...p}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></Svg>;
export const IconLocate = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M12 2.8V6M12 18v3.2M2.8 12H6M18 12h3.2" /></Svg>;
export const IconList = (p: P) => <Svg {...p}><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth={2.6} /></Svg>;
export const IconPencil = (p: P) => <Svg {...p}><path d="M14.8 5.2 18.8 9.2 9 19H5v-4z" /><path d="m13 7 4 4" /></Svg>;
export const IconEditSquare = (p: P) => <Svg {...p}><path d="M11 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-5" /><path d="M17.6 3.9a1.6 1.6 0 0 1 2.3 2.3L12.6 13.5 9.5 14.5l1-3.1z" /></Svg>;
export const IconMegaphone = (p: P) => <Svg {...p}><path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" /></Svg>;
export const IconGift = (p: P) => <Svg {...p}><rect x="4" y="9" width="16" height="11" rx="1.5" /><path d="M3.5 9h17M12 9v11M12 9c-1.5-3.5-5.5-4-5.5-1.5S10 9 12 9zm0 0c1.5-3.5 5.5-4 5.5-1.5S14 9 12 9z" /></Svg>;
export const IconParking = (p: P) => <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M10 16.5v-9h2.8a2.6 2.6 0 0 1 0 5.2H10" /></Svg>;
export const IconShower = (p: P) => <Svg {...p}><path d="M5 20V8a4 4 0 0 1 4-4h0a4 4 0 0 1 4 4" /><path d="M10 8h6M11 12v.01M13.5 12v.01M16 12v.01M12 15v.01M14.5 15v.01M17 15v.01M13 18v.01M15.5 18v.01" strokeWidth={2.2} /></Svg>;
export const IconCouple = (p: P) => <Svg {...p}><circle cx="8.5" cy="8" r="2.6" /><circle cx="15.5" cy="8" r="2.6" /><path d="M3.8 18.5c.5-3 2.3-4.6 4.7-4.6 1.4 0 2.6.6 3.5 1.7.9-1.1 2.1-1.7 3.5-1.7 2.4 0 4.2 1.6 4.7 4.6" /></Svg>;
export const IconGroup = (p: P) => <Svg {...p}><circle cx="12" cy="7.5" r="2.6" /><circle cx="6" cy="10" r="2" /><circle cx="18" cy="10" r="2" /><path d="M7.5 19c.4-3 2.2-4.6 4.5-4.6s4.1 1.6 4.5 4.6M2.8 18c.3-2 1.5-3.1 3.2-3.1M21.2 18c-.3-2-1.5-3.1-3.2-3.1" /></Svg>;
export const IconBed = (p: P) => <Svg {...p}><path d="M3.5 18.5V7M3.5 15h17v3.5M20.5 15v-3a2.5 2.5 0 0 0-2.5-2.5h-7V15" /><circle cx="7.3" cy="11.8" r="1.8" /></Svg>;
export const IconMoon = (p: P) => <Svg {...p}><path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" /></Svg>;
export const IconCopy = (p: P) => <Svg {...p}><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></Svg>;
export const IconShare = (p: P) => <Svg {...p}><path d="M12 15V4M8 7.5 12 3.8l4 3.7M6.5 11H6a1.5 1.5 0 0 0-1.5 1.5v6A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 18 11h-.5" /></Svg>;
export const IconBell = (p: P) => <Svg {...p}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></Svg>;
export const IconHeadset = (p: P) => <Svg {...p}><path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" /><rect x="3.5" y="13" width="4" height="6" rx="1.5" /><rect x="16.5" y="13" width="4" height="6" rx="1.5" /><path d="M18.5 19c0 1.2-1.5 2-4 2H13" /></Svg>;
export const IconChatQ = (p: P) => <Svg {...p}><path d="M12 20a8 8 0 1 0-7-4.1L4 20l4.1-1A8 8 0 0 0 12 20z" /><path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.2M12 16.2h.01" /></Svg>;
export const IconStore = (p: P) => <Svg {...p}><path d="M4 9.5 5.5 4.5h13L20 9.5M4 9.5h16M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0M5.5 12.5v7h13v-7" /><path d="M10 19.5v-4h4v4" /></Svg>;
export const IconHandshake = (p: P) => <Svg {...p}><path d="m3 11 3.5-4 4 1.5L13 7l4.5 1L21 11" /><path d="M6.5 12.5 10 16a1.5 1.5 0 0 0 2.1 0L17.5 11M8.5 14.5l2 2M3 11l3.5 3.5M21 11l-3.5 3" /></Svg>;
export const IconCheck = (p: P) => <Svg strokeWidth={2.2} {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
export const IconPlus = (p: P) => <Svg strokeWidth={2} {...p}><path d="M12 5v14M5 12h14" /></Svg>;
export const IconMinus = (p: P) => <Svg strokeWidth={2} {...p}><path d="M5 12h14" /></Svg>;
export const IconMap = (p: P) => <Svg {...p}><path d="M9 4.5 3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z" /><path d="M9 4.5v13M15 6.5v13" /></Svg>;
export const IconCamera = (p: P) => <Svg {...p}><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z" /><circle cx="12" cy="13" r="3.4" /></Svg>;
export const IconTrash = (p: P) => <Svg {...p}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" /></Svg>;
export const IconEye = (p: P) => <Svg {...p}><path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z" /><circle cx="12" cy="12" r="2.8" /></Svg>;
export const IconNavigate = (p: P) => <Svg {...p}><path d="M20 4 4 10.6l6.6 2.8L13.4 20z" /></Svg>;
export const IconCrown = (p: P) => <Svg {...p}><path d="M4 17.5 3 8l5 4 4-6.5 4 6.5 5-4-1 9.5z" /><path d="M4.5 20.5h15" /></Svg>;
export const IconFire = (p: P) => <Svg {...p}><path d="M12 21a6.5 6.5 0 0 1-6.5-6.5c0-3.4 2.5-5.5 3.5-8.5 1.3 1.4 1.8 2.8 1.8 4.2 1.3-1.3 2.2-3.3 2-6.2 3.4 2.3 5.7 6.2 5.7 10.5A6.5 6.5 0 0 1 12 21z" /><path d="M12 21a2.8 2.8 0 0 1-2.8-2.8c0-1.6 1.4-2.6 2.8-4.4 1.4 1.8 2.8 2.8 2.8 4.4A2.8 2.8 0 0 1 12 21z" /></Svg>;
export const IconSparkle = (p: P) => <Svg {...p}><path d="M12 3.5c.6 4.3 2.5 6.3 6.8 6.8-4.3.6-6.2 2.5-6.8 6.8-.6-4.3-2.5-6.2-6.8-6.8C9.5 9.8 11.4 7.8 12 3.5zM18.5 15.5c.3 1.8 1 2.6 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.2 2.5-1 2.8-2.8z" /></Svg>;
export const IconFlag = (p: P) => <Svg {...p}><path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11" /></Svg>;
export const IconLogout = (p: P) => <Svg {...p}><path d="M14 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h8M15.5 8l4 4-4 4M19.5 12H10" /></Svg>;
export const IconSettings = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="2.8" /><path d="M12 3.5v2.2M12 18.3v2.2M20.5 12h-2.2M5.7 12H3.5M18 6l-1.6 1.6M7.6 16.4 6 18M18 18l-1.6-1.6M7.6 7.6 6 6" /></Svg>;
export const IconReceipt = (p: P) => <Svg {...p}><path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z" /><path d="M9 8h6M9 11.5h6M9 15h3.5" /></Svg>;
export const IconImage = (p: P) => <Svg {...p}><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><circle cx="9" cy="10" r="1.8" /><path d="m20.5 16-4.5-4.5L7 19.5" /></Svg>;

/** 로고 마크: 둥근 네모 안 주머니(포켓) + 지도 핀 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="var(--pa-red)" />
      <path d="M8 10.5h16v5.5a8 8 0 0 1-16 0z" fill="#fff" />
      <path d="M16 24.5s-3.8-3.2-3.8-6.2a3.8 3.8 0 0 1 7.6 0c0 3-3.8 6.2-3.8 6.2z" fill="var(--pa-red)" />
      <circle cx="16" cy="18.2" r="1.3" fill="#fff" />
    </svg>
  );
}

/** 관리사 국적 동그라미 (지도 핀·카드에 씀) — 국기 대신 색 동그라미 + 글자 */
export function TherapistDot({ kind, size = 18 }: { kind: string; size?: number }) {
  const map: Record<string, [string, string]> = {
    한국: ['#2F6FED', '한'], 중국: ['#E5484D', '중'], 태국: ['#7C3AED', '태'], 베트남: ['#F59E0B', '베'],
  };
  const [bg, ch] = map[kind] ?? ['#6B7280', '·'];
  return (
    <span className="inline-flex items-center justify-center rounded-full text-white font-bold flex-shrink-0"
      style={{ width: size, height: size, background: bg, fontSize: size * 0.55 }}>{ch}</span>
  );
}
