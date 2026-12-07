const STATUS: Record<string, { label: string; className: string }> = {
  DRAFT:     { label: '임시저장', className: 'badge-gray' },
  SUBMITTED: { label: '검토대기', className: 'badge badge-yellow' },
  PENDING:   { label: '검토중',   className: 'badge badge-yellow' },
  APPROVED:  { label: '승인됨',   className: 'badge badge-green' },
  REJECTED:  { label: '반려됨',   className: 'badge badge-red' },
  EXPIRED:   { label: '기간만료', className: 'badge-gray' },
};

export default function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] || { label: status, className: 'badge-gray' };
  return <span className={s.className}>{s.label}</span>;
}
