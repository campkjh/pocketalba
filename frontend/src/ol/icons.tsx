// ONE LINE 아이콘 = 토스 흑백 아이콘(~/Documents/흑백아이콘, 261212 사장 "이걸로 교체") — 색은 currentColor(금·회색 그대로)
import type { SVGProps } from 'react';
import { TOSS } from './tossMono';

type P = { size?: number; className?: string; strokeWidth?: number } & Omit<SVGProps<SVGSVGElement>, 'width' | 'height'>;

function T(key: string) {
  const [vb, inner] = TOSS[key];
  const C = ({ size = 24, className, strokeWidth: _sw, ...rest }: P) => (
    <svg width={size} height={size} viewBox={vb} fill="none" className={className} aria-hidden="true" {...rest} dangerouslySetInnerHTML={{ __html: inner }} />
  );
  return C;
}

// ViP 표시 = 브릴리언트 컷 다이아몬드(면마다 농도를 달리해 각진 보석 느낌, 단색 currentColor)
export const Gem = ({ size = 24, className, strokeWidth: _sw, ...rest }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" {...rest} fill="currentColor">
    <path d="M7 4 2 9.5h6.5z" opacity=".9" /><path d="M7 4h5L8.5 9.5z" opacity=".5" /><path d="M12 4 8.5 9.5h7z" opacity=".72" />
    <path d="M12 4h5l-1.5 5.5z" opacity=".5" /><path d="M17 4l5 5.5h-6.5z" opacity=".9" />
    <path d="M2 9.5h6.5L12 21z" /><path d="M8.5 9.5h7L12 21z" opacity=".62" /><path d="M15.5 9.5H22L12 21z" opacity=".84" />
  </svg>
);
export const Crown = Gem;
export const Layers = T('Layers');
export const Chat = T('Chat');
export const ChatPlain = T('ChatPlain');
export const Person = T('Person');
export const Menu = T('Menu');
export const Back = T('Back');
// 가는 꺾쇠(아만 결) — 꽉 찬 삼각 화살표 대신
const Chev = (d: string) => ({ size = 24, className, strokeWidth = 1.5, ...rest }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="square" className={className} aria-hidden="true" {...rest}><path d={d} /></svg>
);
export const Next = Chev('M9 5.5 15.5 12 9 18.5');
export const Down = Chev('M5.5 9 12 15.5 18.5 9');
export const Close = T('Close');
export const Check = T('Check');
export const CheckCircle = T('CheckCircle');
export const Bookmark = T('Bookmark');
export const BookmarkFill = T('BookmarkFill');
export const Star = T('Star');
export const StarLine = T('StarLine');
export const Pin = T('Pin');
export const Pencil = T('Pencil');
export const Eye = T('Eye');
export const Heart = T('Heart');
export const Search = T('Search');
export const MapIcon = T('MapIcon');
export const List = T('List');
export const Phone = T('Phone');
export const Calendar = T('Calendar');
export const Clock = T('Clock');
export const Info = T('Info');
export const Shield = T('Shield');
export const Lock = T('Lock');
export const Bell = T('Bell');
export const Gear = T('Gear');
export const Coin = T('Coin');
export const Egg = T('Egg');
export const Megaphone = T('Megaphone');
export const Receipt = T('Receipt');
export const Doc = T('Doc');
export const Upload = T('Upload');
export const Plus = T('Plus');
export const Logout = T('Logout');
export const Building = T('Building');
export const User2 = T('User2');
export const Mobile = T('Mobile');
export const Concierge = T('Concierge');
export const Tuxedo = T('Tuxedo');
export const Headset = T('Headset');
export const DocCheck = T('DocCheck');
export const Diamond = T('Diamond');
export const Car = T('Car');
export const Sofa = T('Sofa');
export const Glass = T('Glass');
export const Tap = T('Tap');
export const Store = T('Store');
export const Handshake = T('Handshake');
export const Flag = T('Flag');
export const Yacht = T('Yacht');
export const Villa = T('Villa');
export const Golf = T('Golf');
export const Moon = T('Moon');
export const Grid = T('Grid');
export const Spark = T('Spark');
export const CrownFill = Gem;

export const Kakao = ({ size = 20, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path fill="currentColor" d="M12 4C7 4 3 7.1 3 11c0 2.5 1.7 4.7 4.2 5.9l-.9 3.4c-.1.3.3.6.6.4l4-2.7c.4 0 .7.1 1.1.1 5 0 9-3.1 9-7S17 4 12 4Z" />
  </svg>
);
