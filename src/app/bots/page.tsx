'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/shared/StatusBadge';
import { formatUsd, formatTimeAgo } from '@/lib/utils';
import { STRATEGY_META } from '@/lib/constants';
import type { BotConfig, StrategyType } from '@/lib/types';

export default function BotsPage() {
  const [bots, setBots] = useState<BotConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/bots')
      .then((r) => r.json())
      .then((data) => { setBots(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Trading Bots</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Manage your automated trading strategies</p>
        </div>
        <Link
          href="/bots/new"
          className="px-4 py-2.5 rounded-xl font-medium text-sm transition"
          style={{ background: 'var(--primary)', color: '#fff' }}
        >
          + Create Bot
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>Loading...</div>
      ) : bots.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <div className="text-4xl mb-4">🤖</div>
          <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>No bots yet</h3>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
            Create your first trading bot to start automated trading
          </p>
          <Link href="/bots/new" className="px-6 py-3 rounded-xl font-medium text-sm transition inline-block"
            style={{ background: 'var(--primary)', color: '#fff' }}>
            Create Your First Bot
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bots.map((bot) => {
            const meta = STRATEGY_META[bot.strategy as StrategyType];
            return (
              <Link key={bot.id} href={`/bots/${bot.id}`}>
                <div className="glass-card p-5 transition hover:border-blue-500/30 cursor-pointer">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{bot.name}</h3>
                    <StatusBadge status={bot.status} />
                  </div>
                  <div className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <div className="flex justify-between">
                      <span>Strategy</span>
                      <span style={{ color: 'var(--text-primary)' }}>{meta?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pair</span>
                      <span style={{ color: 'var(--text-primary)' }}>{bot.pair}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Capital</span>
                      <span style={{ color: 'var(--text-primary)' }}>{formatUsd(bot.capital)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Leverage</span>
                      <span style={{ color: 'var(--text-primary)' }}>{bot.leverage}x</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Created</span>
                      <span>{formatTimeAgo(bot.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
