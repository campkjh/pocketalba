export default function Logo({ className = '' }: { className?: string }) {
  return <img src="/logo.svg" alt="포켓알바" className={className} />;
}
