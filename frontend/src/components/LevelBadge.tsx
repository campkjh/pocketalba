const LEVELS: Record<string, { label: string; className: string }> = {
  BRONZE:   { label: 'Bronze',   className: 'badge bg-amber-100 text-amber-700' },
  SILVER:   { label: 'Silver',   className: 'badge bg-gray-200 text-gray-600' },
  GOLD:     { label: 'Gold',     className: 'badge bg-yellow-100 text-yellow-700' },
  EMERALD:  { label: 'Emerald',  className: 'badge bg-emerald-100 text-emerald-700' },
  PLATINUM: { label: 'Platinum', className: 'badge bg-cyan-100 text-cyan-700' },
  DIAMOND:  { label: 'Diamond',  className: 'badge bg-blue-100 text-blue-700' },
  RUBY:     { label: 'Ruby',     className: 'badge bg-rose-100 text-rose-700' },
  IMPERIAL: { label: 'Imperial', className: 'badge bg-purple-100 text-purple-700' },
  LEGEND:   { label: 'Legend',   className: 'badge bg-gradient-to-r from-primary-500 to-purple-500 text-white' },
};

export default function LevelBadge({ level }: { level: string }) {
  const l = LEVELS[level] || LEVELS['BRONZE'];
  return <span className={l.className}>{l.label}</span>;
}
