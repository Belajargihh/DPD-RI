import type { AspirationStatus } from '@/types/portal';
import { STATUS_BADGE_STYLES } from '@/lib/constants';

const DOT_COLOR: Record<AspirationStatus, string> = {
  Masuk: 'bg-slate-500',
  'Diverifikasi Admin': 'bg-status-amber',
  'Diteruskan ke Senator/Komite': 'bg-navy',
  Selesai: 'bg-status-green',
};

export function StatusBadge({ status }: { status: AspirationStatus }) {
  const style = STATUS_BADGE_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${DOT_COLOR[status]}`} />
      {status}
    </span>
  );
}
