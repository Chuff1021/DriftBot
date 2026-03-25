'use client';

import type { BotStatus } from '@/lib/types';

const STATUS_STYLES: Record<BotStatus, { bg: string; text: string; dot: string }> = {
  running: { bg: 'rgba(0, 192, 118, 0.1)', text: 'var(--profit)', dot: 'running' },
  stopped: { bg: 'rgba(132, 142, 156, 0.1)', text: 'var(--text-secondary)', dot: 'stopped' },
  paused: { bg: 'rgba(240, 185, 11, 0.1)', text: 'var(--warning)', dot: 'paused' },
  error: { bg: 'rgba(246, 70, 93, 0.1)', text: 'var(--loss)', dot: 'error' },
};

export default function StatusBadge({ status }: { status: BotStatus }) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize"
      style={{ background: style.bg, color: style.text }}
    >
      <span className={`status-dot ${style.dot}`} />
      {status}
    </span>
  );
}
