'use client';

import { useAppStore } from '@/lib/store';
import { formatUsd, formatPnl, formatTimeAgo } from '@/lib/utils';

export default function RecentTradesTable() {
  const { recentTrades } = useAppStore();
  const trades = recentTrades.slice(0, 15);

  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
        Recent Trades
      </h3>

      {trades.length === 0 ? (
        <div className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>
          <div className="text-2xl mb-2">📋</div>
          <div className="text-sm">No trades yet</div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="pb-2 text-left font-medium">Time</th>
                <th className="pb-2 text-left font-medium">Pair</th>
                <th className="pb-2 text-left font-medium">Side</th>
                <th className="pb-2 text-left font-medium">Action</th>
                <th className="pb-2 text-right font-medium">Price</th>
                <th className="pb-2 text-right font-medium">Size</th>
                <th className="pb-2 text-right font-medium">P&L</th>
              </tr>
            </thead>
            <tbody>
              {trades.map((trade) => (
                <tr
                  key={trade.id}
                  className="animate-slide-up"
                  style={{ borderBottom: '1px solid rgba(43, 47, 54, 0.3)' }}
                >
                  <td className="py-2" style={{ color: 'var(--text-secondary)' }}>
                    {formatTimeAgo(trade.timestamp)}
                  </td>
                  <td className="py-2 font-medium" style={{ color: 'var(--text-primary)' }}>
                    {trade.pair}
                  </td>
                  <td className="py-2">
                    <span
                      className="px-1.5 py-0.5 rounded text-xs font-medium"
                      style={{
                        background: trade.side === 'long' ? 'rgba(0, 192, 118, 0.1)' : 'rgba(246, 70, 93, 0.1)',
                        color: trade.side === 'long' ? 'var(--profit)' : 'var(--loss)',
                      }}
                    >
                      {trade.side.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-2 capitalize" style={{ color: 'var(--text-secondary)' }}>
                    {trade.action}
                  </td>
                  <td className="py-2 text-right font-mono" style={{ color: 'var(--text-primary)' }}>
                    {formatUsd(trade.price)}
                  </td>
                  <td className="py-2 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>
                    {trade.size.toFixed(4)}
                  </td>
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
  );
}
