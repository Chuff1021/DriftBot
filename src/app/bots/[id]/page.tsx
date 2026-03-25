'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import StatusBadge from '@/components/shared/StatusBadge';
import MetricCard from '@/components/shared/MetricCard';
import { formatUsd, formatPnl, formatTimeAgo, formatTimestamp } from '@/lib/utils';
import { STRATEGY_META } from '@/lib/constants';
import type { BotConfig, Trade, StrategyType } from '@/lib/types';

export default function BotDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [bot, setBot] = useState<BotConfig | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  const botId = params.id as string;

  useEffect(() => {
    Promise.all([
      fetch(`/api/bots/${botId}`).then((r) => r.json()),
      fetch(`/api/trades?botId=${botId}`).then((r) => r.json()),
    ]).then(([botData, tradeData]) => {
      setBot(botData);
      setTrades(tradeData);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [botId]);

  const handleStart = async () => {
    // Ensure engine is running first
    await fetch('/api/engine/start', { method: 'POST' });
    await fetch(`/api/bots/${botId}/start`, { method: 'POST' });
    setBot((b) => b ? { ...b, status: 'running' } : b);
  };

  const handleStop = async () => {
    await fetch(`/api/bots/${botId}/stop`, { method: 'POST' });
    setBot((b) => b ? { ...b, status: 'stopped' } : b);
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this bot?')) return;
    await fetch(`/api/bots/${botId}`, { method: 'DELETE' });
    router.push('/bots');
  };

  if (loading) {
    return <div className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>Loading...</div>;
  }

  if (!bot) {
    return <div className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>Bot not found</div>;
  }

  const meta = STRATEGY_META[bot.strategy as StrategyType];
  const closingTrades = trades.filter((t) => t.action === 'close');
  const totalPnl = closingTrades.reduce((s, t) => s + t.realizedPnl, 0);
  const wins = closingTrades.filter((t) => t.realizedPnl > 0).length;
  const winRate = closingTrades.length > 0 ? wins / closingTrades.length : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>{bot.name}</h1>
            <StatusBadge status={bot.status} />
          </div>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            {meta?.name} · {bot.pair} · {bot.leverage}x leverage
          </p>
        </div>
        <div className="flex gap-2">
          {bot.status === 'running' ? (
            <button onClick={handleStop} className="px-4 py-2 rounded-lg text-sm font-medium transition"
              style={{ background: 'rgba(246, 70, 93, 0.1)', color: 'var(--loss)', border: '1px solid var(--loss)' }}>
              Stop Bot
            </button>
          ) : (
            <button onClick={handleStart} className="px-4 py-2 rounded-lg text-sm font-medium transition"
              style={{ background: 'var(--profit)', color: '#fff' }}>
              Start Bot
            </button>
          )}
          <button onClick={handleDelete} className="px-4 py-2 rounded-lg text-sm font-medium transition"
            style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            Delete
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard title="Capital" value={formatUsd(bot.capital)} />
        <MetricCard title="Total P&L" value={formatPnl(totalPnl)} color={totalPnl >= 0 ? 'var(--profit)' : 'var(--loss)'} />
        <MetricCard title="Win Rate" value={closingTrades.length > 0 ? `${(winRate * 100).toFixed(1)}%` : 'N/A'} />
        <MetricCard title="Total Trades" value={String(trades.length)} />
      </div>

      {/* Trade History */}
      <div className="glass-card p-4">
        <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Trade History</h3>

        {trades.length === 0 ? (
          <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
            <div className="text-sm">No trades yet. Start the bot to begin trading.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <th className="pb-2 text-left font-medium">Time</th>
                  <th className="pb-2 text-left font-medium">Side</th>
                  <th className="pb-2 text-left font-medium">Action</th>
                  <th className="pb-2 text-right font-medium">Price</th>
                  <th className="pb-2 text-right font-medium">Size</th>
                  <th className="pb-2 text-right font-medium">Fee</th>
                  <th className="pb-2 text-right font-medium">P&L</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((trade) => (
                  <tr key={trade.id} style={{ borderBottom: '1px solid rgba(43, 47, 54, 0.3)' }}>
                    <td className="py-2" style={{ color: 'var(--text-secondary)' }}>{formatTimestamp(trade.timestamp)}</td>
                    <td className="py-2">
                      <span style={{ color: trade.side === 'long' ? 'var(--profit)' : 'var(--loss)' }}>
                        {trade.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 capitalize" style={{ color: 'var(--text-secondary)' }}>{trade.action}</td>
                    <td className="py-2 text-right font-mono" style={{ color: 'var(--text-primary)' }}>{formatUsd(trade.price)}</td>
                    <td className="py-2 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>{trade.size.toFixed(4)}</td>
                    <td className="py-2 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>{formatUsd(trade.feeUsd)}</td>
                    <td className="py-2 text-right font-mono" style={{
                      color: trade.realizedPnl > 0 ? 'var(--profit)' : trade.realizedPnl < 0 ? 'var(--loss)' : 'var(--text-secondary)',
                    }}>
                      {trade.action === 'close' ? formatPnl(trade.realizedPnl) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
