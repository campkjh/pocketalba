// ONE LINE 아이콘: 1.5 굵기 가는 선 (금색은 currentColor 로)
import type { ReactNode, SVGProps } from 'react';

type P = { size?: number; className?: string; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, 'width' | 'height'>;

function I({ size = 24, className, strokeWidth = 1.5, children, ...rest }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

export const Crown = (p: P) => <I {...p}><path d="M3.5 8.5 7.6 12l4.4-6.5 4.4 6.5 4.1-3.5-1.6 9.5H5.1z" /><path d="M5.5 20.5h13" /></I>;
export const CrownFill = ({ size = 24, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M3.5 8.5 7.6 12l4.4-6.5 4.4 6.5 4.1-3.5-1.6 9.5H5.1z" fill="currentColor" />
    <path d="M5.5 20.5h13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
export const Layers = (p: P) => <I {...p}><path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8z" /><path d="m3.5 12 8.5 4.5 8.5-4.5" /><path d="m3.5 16 8.5 4.5 8.5-4.5" /></I>;
export const Chat = (p: P) => <I {...p}><path d="M20 12.2c0 4-3.6 7.1-8 7.1-1 0-2-.15-2.9-.45L4.5 20l1.2-3.6C4.6 15.2 4 13.8 4 12.2 4 8.2 7.6 5 12 5s8 3.2 8 7.2Z" /><path d="M8.5 12.2h.01M12 12.2h.01M15.5 12.2h.01" strokeWidth="2.2" /></I>;
export const ChatPlain = (p: P) => <I {...p}><path d="M20 11.5c0 4-3.6 7-8 7-1 0-2-.15-2.9-.45L4.5 19.5l1.2-3.6C4.6 14.7 4 13.2 4 11.5 4 7.5 7.6 4.5 12 4.5s8 3 8 7Z" /></I>;
export const Person = (p: P) => <I {...p}><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20.2c.9-3.6 4-5.7 7.5-5.7s6.6 2.1 7.5 5.7" /></I>;
export const Menu = (p: P) => <I {...p}><path d="M4 7h16M4 12h16M4 17h16" /></I>;
export const Back = (p: P) => <I {...p}><path d="M15 5 8 12l7 7" /></I>;
export const Next = (p: P) => <I {...p}><path d="m9 5 7 7-7 7" /></I>;
export const Down = (p: P) => <I {...p}><path d="m6 9 6 6 6-6" /></I>;
export const Close = (p: P) => <I {...p}><path d="M6 6l12 12M18 6 6 18" /></I>;
export const Check = (p: P) => <I {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></I>;
export const CheckCircle = (p: P) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="m8.2 12.2 2.6 2.6 5-5.2" /></I>;
export const Bookmark = (p: P) => <I {...p}><path d="M6.5 4h11v16.5L12 16.6l-5.5 3.9z" /></I>;
export const BookmarkFill = ({ size = 24, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true"><path d="M6.5 4h11v16.5L12 16.6l-5.5 3.9z" fill="currentColor" /></svg>
);
export const Star = ({ size = 14, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path fill="currentColor" d="m12 3.2 2.65 5.6 6.1.75-4.5 4.2 1.18 6.05L12 16.8l-5.43 3 1.18-6.05-4.5-4.2 6.1-.75z" />
  </svg>
);
export const StarLine = (p: P) => <I {...p}><path d="m12 3.2 2.65 5.6 6.1.75-4.5 4.2 1.18 6.05L12 16.8l-5.43 3 1.18-6.05-4.5-4.2 6.1-.75z" /></I>;
export const Pin = (p: P) => <I {...p}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></I>;
export const Pencil = (p: P) => <I {...p}><path d="M4.5 19.5 5.3 15 15.8 4.5a2 2 0 0 1 2.8 0l.9.9a2 2 0 0 1 0 2.8L9 18.7z" /><path d="m13.8 6.5 3.7 3.7" /></I>;
export const Eye = (p: P) => <I {...p}><path d="M2.8 12S6.2 5.8 12 5.8 21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" /><circle cx="12" cy="12" r="2.8" /></I>;
export const Heart = (p: P) => <I {...p}><path d="M12 19.5s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10-7.5 10Z" /></I>;
export const Search = (p: P) => <I {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.3-4.3" /></I>;
export const MapIcon = (p: P) => <I {...p}><path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" /><path d="M9 4.5v13M15 6.5v13" /></I>;
export const List = (p: P) => <I {...p}><path d="M9 6.5h11M9 12h11M9 17.5h11" /><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" strokeWidth="2.4" /></I>;
export const Phone = (p: P) => <I {...p}><path d="M6.6 3.8h3l1.4 4-2 1.3a11 11 0 0 0 5.9 5.9l1.3-2 4 1.4v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 6a2 2 0 0 1 2-2.2Z" /></I>;
export const Calendar = (p: P) => <I {...p}><rect x="3.8" y="5.2" width="16.4" height="15" rx="2.5" /><path d="M3.8 9.8h16.4M8.2 3.3v3.6M15.8 3.3v3.6" /><path d="m9 14.6 2 2 4-4" /></I>;
export const Clock = (p: P) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></I>;
export const Info = (p: P) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.2M12 7.9h.01" /></I>;
export const Shield = (p: P) => <I {...p}><path d="M12 3.3 19 6v5.6c0 4.4-3 7.8-7 9.1-4-1.3-7-4.7-7-9.1V6z" /><path d="m8.8 12 2.3 2.3 4.2-4.4" /></I>;
export const Lock = (p: P) => <I {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.4" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></I>;
export const Bell = (p: P) => <I {...p}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></I>;
export const Gear = (p: P) => <I {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.4-2.3.9a7.5 7.5 0 0 0-2.6-1.5L14.1 2.6h-4.2L9.5 5a7.5 7.5 0 0 0-2.6 1.5l-2.3-.9-2 3.4 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.4 2.3-.9A7.5 7.5 0 0 0 9.5 19l.4 2.4h4.2l.4-2.4a7.5 7.5 0 0 0 2.6-1.5l2.3.9 2-3.4z" /></I>;
export const Coin = (p: P) => <I {...p}><ellipse cx="12" cy="7" rx="7" ry="3" /><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7" /><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></I>;
export const Egg = (p: P) => <I {...p}><path d="M12 3.3c3.6 0 6.5 5.4 6.5 9.6A6.5 6.5 0 0 1 5.5 12.9C5.5 8.7 8.4 3.3 12 3.3Z" /><path d="M9 12.5c.4-1.6 1.4-2.8 2.6-3.3" /></I>;
export const Megaphone = (p: P) => <I {...p}><path d="M4 10v4a1.5 1.5 0 0 0 1.5 1.5H7l9 4.5V4L7 8.5H5.5A1.5 1.5 0 0 0 4 10Z" /><path d="m7.5 15.5 1.3 4.2a1.3 1.3 0 0 0 2.5-.7l-.9-3.3M19 9.5a3.5 3.5 0 0 1 0 5" /></I>;
export const Receipt = (p: P) => <I {...p}><path d="M6 3.5h12v17l-2.4-1.5-2.4 1.5-2.4-1.5-2.4 1.5L6 20.5z" /><path d="M9 8.5h6M9 12h6M9 15.5h3.5" /></I>;
export const Doc = (p: P) => <I {...p}><path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z" /><path d="M14 3.5v5h5M8.5 13h7M8.5 16.5h5" /></I>;
export const Upload = (p: P) => <I {...p}><path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9" /><path d="M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></I>;
export const Plus = (p: P) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
export const Logout = (p: P) => <I {...p}><path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14" /><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15" /></I>;
export const Building = (p: P) => <I {...p}><path d="M4.5 20.5V5.5l8-2.5v17.5M12.5 8.5h7v12" /><path d="M7.5 8h2M7.5 11.5h2M7.5 15h2M15.5 12h1.5M15.5 15.5h1.5M3 20.5h18" /></I>;
export const User2 = (p: P) => <I {...p}><circle cx="12" cy="8.5" r="3.5" /><path d="M5.5 19.5c.8-3.2 3.5-5 6.5-5s5.7 1.8 6.5 5" /></I>;
export const Kakao = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path fill="currentColor" d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9l-.9 3.4c-.1.3.3.6.6.4l4-2.7c.4 0 .7.1 1.1.1 5 0 9-3.1 9-7S17 4 12 4Z" />
  </svg>
);
export const Mobile = (p: P) => <I {...p}><rect x="7" y="3" width="10" height="18" rx="2.4" /><path d="M11 17.6h2" /></I>;

// 혜택·특징 아이콘 (둥근 테두리 안에 넣어 씀)
export const Concierge = (p: P) => <I {...p}><path d="M4 17.5h16M5.5 17.5a6.5 6.5 0 0 1 13 0" /><path d="M12 8.5V7M10.5 7h3M3.5 20h17" /></I>;
export const Tuxedo = (p: P) => <I {...p}><path d="M8 3.8 12 7l4-3.2 3.8 2.2-1.3 14.2H5.5L4.2 6z" /><path d="m10 8.8 2 1.3 2-1.3-2-1.6zM12 11.5v7" /></I>;
export const Headset = (p: P) => <I {...p}><path d="M4.5 13.5V12a7.5 7.5 0 0 1 15 0v1.5" /><rect x="3.5" y="13" width="3.5" height="5.5" rx="1.4" /><rect x="17" y="13" width="3.5" height="5.5" rx="1.4" /><path d="M19 18.5c0 1.4-1.6 2.3-4 2.3h-1.5" /></I>;
export const DocCheck = (p: P) => <I {...p}><path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4.5" /><path d="M13.5 3.5v5h5V11" /><circle cx="16.8" cy="16.8" r="3.8" /><path d="m15.2 16.9 1.2 1.2 2.1-2.3" /></I>;
export const Diamond = (p: P) => <I {...p}><path d="M7 4h10l3.5 5L12 20.5 3.5 9z" /><path d="M3.5 9h17M9.5 4 8 9l4 11.5M14.5 4 16 9l-4 11.5" /></I>;
export const Car = (p: P) => <I {...p}><path d="M5 16.5v2.2M19 16.5v2.2M4 16.5h16v-4l-1.8-4.6a2 2 0 0 0-1.9-1.3H7.7a2 2 0 0 0-1.9 1.3L4 12.5z" /><path d="M4 12.5h16M7 14.5h1.5M15.5 14.5H17" /></I>;
export const Sofa = (p: P) => <I {...p}><path d="M5.5 11V8.5A2.5 2.5 0 0 1 8 6h8a2.5 2.5 0 0 1 2.5 2.5V11" /><path d="M3.5 12.5a1.8 1.8 0 0 1 3.5 0V15h10v-2.5a1.8 1.8 0 0 1 3.5 0v5h-17z" /><path d="M5.5 17.5V19M18.5 17.5V19" /></I>;
export const Glass = (p: P) => <I {...p}><path d="M7 3.5h10l-.6 5.2A4.4 4.4 0 0 1 12 12.6a4.4 4.4 0 0 1-4.4-3.9z" /><path d="M12 12.6v7.4M8.5 20.5h7M7.4 7h9.2" /></I>;
export const Tap = (p: P) => <I {...p}><path d="M9.5 11V5.8a1.5 1.5 0 0 1 3 0V11" /><path d="M12.5 10.5v-1a1.5 1.5 0 0 1 3 0v1.5M15.5 10.5a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.6-2.2L4.8 15a1.5 1.5 0 0 1 2.2-2l2.5 2.3" /></I>;
export const Store = (p: P) => <I {...p}><path d="M4 9.5 5.5 4.5h13L20 9.5" /><path d="M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /><path d="M5.5 11.5v9h13v-9M10 20.5v-5h4v5" /></I>;
export const Handshake = (p: P) => <I {...p}><path d="m3 11 3.5-4 3.5 1.5 2-1.5 3 0 5.5 4" /><path d="m3 11 4.5 5 1.5-1.2 1.5 1.6 1.5-1.2 1.6 1.6 1.4-1.3 1.5 1.3L20.5 11" /><path d="m12 8.5-3 3 1.4 1.4 2.6-1.4 3.3 3" /></I>;
export const Flag = (p: P) => <I {...p}><path d="M5.5 20.5v-16M5.5 4.5h11l-2.3 4 2.3 4h-11" /></I>;
export const Yacht = (p: P) => <I {...p}><path d="M3 16.5h18l-2.5 3.5H5.5z" /><path d="M11 4v12.5M11 5l7 9.5h-7M11 7.5 5.5 14.5H11" /></I>;
export const Villa = (p: P) => <I {...p}><path d="M3.5 11 12 4.5l8.5 6.5" /><path d="M5.5 9.5v10.5h13V9.5M10 20v-5.5h4V20" /></I>;
export const Golf = (p: P) => <I {...p}><path d="M8 20.5V3.5l8 3.5-8 3.5" /><ellipse cx="12" cy="20" rx="7" ry="1.5" /></I>;
export const Moon = (p: P) => <I {...p}><circle cx="12" cy="12" r="8" /></I>;
export const Grid = (p: P) => <I {...p}><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></I>;
export const Spark = (p: P) => <I {...p}><path d="M12 3.5 13.8 10.2 20.5 12l-6.7 1.8L12 20.5l-1.8-6.7L3.5 12l6.7-1.8z" /></I>;
