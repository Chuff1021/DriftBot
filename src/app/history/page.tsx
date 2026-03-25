'use client';

import { useEffect, useState } from 'react';
import { formatUsd, formatPnl, formatTimestamp } from '@/lib/utils';
import type { Trade } from '@/lib/types';

export default function HistoryPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/trades')
      .then((r) => r.json())
      .then((data) => { setTrades(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const totalPnl = trades.filter((t) => t.action === 'close').reduce((s, t) => s + t.realizedPnl, 0);
  const totalFees = trades.reduce((s, t) => s + t.feeUsd, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Trade History</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {trades.length} trades · Total P&L: <span style={{ color: totalPnl >= 0 ? 'var(--profit)' : 'var(--loss)' }}>{formatPnl(totalPnl)}</span> · Fees: {formatUsd(totalFees)}
        </p>
      </div>

      <div className="glass-card p-4">
        {loading ? (
          <div className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>Loading...</div>
        ) : trades.length === 0 ? (
          <div className="text-center py-16" style={{ color: 'var(--text-secondary)' }}>
            <div className="text-4xl mb-4">📋</div>
            <div className="text-sm">No trades recorded yet</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <th className="pb-2 text-left font-medium">Time</th>
                  <th className="pb-2 text-left font-medium">Bot</th>
                  <th className="pb-2 text-left font-medium">Pair</th>
                  <th className="pb-2 text-left font-medium">Strategy</th>
                  <th className="pb-2 text-left font-medium">Side</th>
                  <th className="pb-2 text-left font-medium">Action</th>
                  <th className="pb-2 text-right font-medium">Price</th>
                  <th className="pb-2 text-right font-medium">Size</th>
                  <th className="pb-2 text-right font-medium">Notional</th>
                  <th className="pb-2 text-right font-medium">Fee</th>
                  <th className="pb-2 text-right font-medium">P&L</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((trade) => (
                  <tr key={trade.id} style={{ borderBottom: '1px solid rgba(43, 47, 54, 0.3)' }}>
                    <td className="py-2" style={{ color: 'var(--text-secondary)' }}>{formatTimestamp(trade.timestamp)}</td>
                    <td className="py-2 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>{trade.botId.slice(0, 8)}</td>
                    <td className="py-2 font-medium" style={{ color: 'var(--text-primary)' }}>{trade.pair}</td>
                    <td className="py-2 capitalize" style={{ color: 'var(--text-secondary)' }}>{trade.strategy.replace('_', ' ')}</td>
                    <td className="py-2">
                      <span style={{ color: trade.side === 'long' ? 'var(--profit)' : 'var(--loss)' }}>
                        {trade.side.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2 capitalize" style={{ color: 'var(--text-secondary)' }}>{trade.action}</td>
                    <td className="py-2 text-right font-mono" style={{ color: 'var(--text-primary)' }}>{formatUsd(trade.price)}</td>
                    <td className="py-2 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>{trade.size.toFixed(4)}</td>
                    <td className="py-2 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>{formatUsd(trade.notionalUsd)}</td>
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
