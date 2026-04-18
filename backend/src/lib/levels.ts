// Levels based on totalCharged credits (100 credits = 100,000 KRW)
export const LEVELS = [
  { name: 'BRONZE',   min: 0 },
  { name: 'SILVER',   min: 100 },
  { name: 'GOLD',     min: 300 },
  { name: 'EMERALD',  min: 500 },
  { name: 'PLATINUM', min: 1000 },
  { name: 'DIAMOND',  min: 3000 },
  { name: 'RUBY',     min: 5000 },
  { name: 'IMPERIAL', min: 10000 },
  { name: 'LEGEND',   min: 100000 },
];

export function calculateLevel(totalCharged: number): string {
  let level = 'BRONZE';
  for (const l of LEVELS) {
    if (totalCharged >= l.min) level = l.name;
    else break;
  }
  return level;
}

export const LEVEL_COLORS: Record<string, string> = {
  BRONZE:   '#cd7f32',
  SILVER:   '#c0c0c0',
  GOLD:     '#ffd700',
  EMERALD:  '#50c878',
  PLATINUM: '#e5e4e2',
  DIAMOND:  '#b9f2ff',
  RUBY:     '#e0115f',
  IMPERIAL: '#7b2d8b',
  LEGEND:   '#ff4500',
};
