'use client';

import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatUsd } from '@/lib/utils';
import { STRATEGY_META } from '@/lib/constants';
import type { StrategyType } from '@/lib/types';

export default function ActiveBotsPanel() {
  const { bots } = useAppStore();

  const activeBots = bots.filter((b) => b.status === 'running');

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Active Bots
        </h3>
        <Link
          href="/bots/new"
          className="text-xs px-3 py-1.5 rounded-lg font-medium transition"
          style={{ background: 'var(--primary)', color: '#fff' }}
        >
          + New Bot
        </Link>
      </div>

      {activeBots.length === 0 ? (
        <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
          <div className="text-2xl mb-2">🤖</div>
          <div className="text-sm">No active bots</div>
          <Link href="/bots/new" className="text-xs mt-2 inline-block" style={{ color: 'var(--primary)' }}>
            Create your first bot
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {activeBots.map((bot) => {
            const meta = STRATEGY_META[bot.strategy as StrategyType];
            return (
              <Link
                key={bot.id}
                href={`/bots/${bot.id}`}
                className="flex items-center justify-between p-3 rounded-lg transition"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center gap-3">
                  <div className="text-lg">{meta?.icon === 'TrendingUp' ? '📈' : meta?.icon === 'Grid3x3' ? '📊' : meta?.icon === 'ArrowLeftRight' ? '↔️' : meta?.icon === 'Clock' ? '⏰' : '💰'}</div>
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {bot.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {meta?.name} · {bot.pair} · {bot.leverage}x
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <StatusBadge status={bot.status} />
                  <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {formatUsd(bot.capital)}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {bots.length > activeBots.length && (
        <div className="mt-3 text-center">
          <Link href="/bots" className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            View all {bots.length} bots →
          </Link>
        </div>
      )}
    </div>
  );
}
