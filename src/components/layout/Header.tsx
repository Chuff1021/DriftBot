'use client';

import { useAppStore } from '@/lib/store';
import { formatUsd, formatPnl, formatPercent } from '@/lib/utils';

export default function Header() {
  const { equity, dailyPnl, drawdownPct, engineStatus, toggleSidebar } = useAppStore();

  const statusColor = {
    running: 'var(--profit)',
    stopped: 'var(--text-secondary)',
    starting: 'var(--warning)',
    error: 'var(--loss)',
  }[engineStatus];

  return (
    <header
      className="fixed top-0 right-0 z-30 flex items-center justify-between px-6 h-14"
      style={{
        left: '220px',
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      {/* Left: Menu toggle + Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg hover:opacity-80 transition"
          style={{ color: 'var(--text-secondary)' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
      </div>

      {/* Center: Key Metrics */}
      <div className="flex items-center gap-6">
        <MetricPill label="Balance" value={formatUsd(equity)} />
        <MetricPill
          label="Daily P&L"
          value={formatPnl(dailyPnl)}
          color={dailyPnl >= 0 ? 'var(--profit)' : 'var(--loss)'}
        />
        <MetricPill
          label="Drawdown"
          value={formatPercent(-drawdownPct)}
          color={drawdownPct > 0.05 ? 'var(--loss)' : 'var(--text-secondary)'}
        />
      </div>

      {/* Right: Engine status */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`status-dot ${engineStatus}`}
          />
          <span className="text-xs font-medium capitalize" style={{ color: statusColor }}>
            {engineStatus}
          </span>
        </div>
      </div>
    </header>
  );
}

function MetricPill({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span className="text-sm font-semibold" style={{ color: color ?? 'var(--text-primary)' }}>
        {value}
      </span>
    </div>
  );
}
