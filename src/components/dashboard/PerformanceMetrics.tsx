'use client';

import { useAppStore } from '@/lib/store';
import MetricCard from '@/components/shared/MetricCard';
import { formatUsd, formatPnl, formatPercent } from '@/lib/utils';

export default function PerformanceMetrics() {
  const { equity, dailyPnl, drawdownPct, recentTrades, bots } = useAppStore();

  const activeBots = bots.filter((b) => b.status === 'running').length;
  const closingTrades = recentTrades.filter((t) => t.action === 'close');
  const wins = closingTrades.filter((t) => t.realizedPnl > 0).length;
  const winRate = closingTrades.length > 0 ? wins / closingTrades.length : 0;
  const totalPnl = closingTrades.reduce((s, t) => s + t.realizedPnl, 0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <MetricCard
        title="Total Equity"
        value={formatUsd(equity)}
        subtitle={formatPnl(totalPnl) + ' all time'}
        trend={totalPnl >= 0 ? 'up' : 'down'}
      />
      <MetricCard
        title="Daily P&L"
        value={formatPnl(dailyPnl)}
        color={dailyPnl >= 0 ? 'var(--profit)' : 'var(--loss)'}
        trend={dailyPnl >= 0 ? 'up' : 'down'}
      />
      <MetricCard
        title="Win Rate"
        value={closingTrades.length > 0 ? formatPercent(winRate, 1).replace('+', '') : 'N/A'}
        subtitle={`${wins}W / ${closingTrades.length - wins}L (${closingTrades.length} trades)`}
        color={winRate > 0.5 ? 'var(--profit)' : winRate > 0 ? 'var(--loss)' : undefined}
      />
      <MetricCard
        title="Active Bots"
        value={String(activeBots)}
        subtitle={`${bots.length} total`}
        color="var(--primary)"
      />
    </div>
  );
}
