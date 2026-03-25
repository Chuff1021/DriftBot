import { getDatabase } from './database';
import type { MetricsSnapshot } from '@/lib/types';

export class MetricsStore {
  record(snapshot: MetricsSnapshot): void {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO metrics_snapshots (bot_id, equity_usd, realized_pnl, unrealized_pnl, drawdown_pct, win_count, loss_count, total_trades, sharpe_ratio, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      snapshot.botId, snapshot.equityUsd, snapshot.realizedPnl,
      snapshot.unrealizedPnl, snapshot.drawdownPct, snapshot.winCount,
      snapshot.lossCount, snapshot.totalTrades, snapshot.sharpeRatio,
      snapshot.timestamp
    );
  }

  getEquityCurve(botId: string | null, limit: number = 500): { timestamp: number; equity: number }[] {
    const db = getDatabase();
    const query = botId
      ? 'SELECT timestamp, equity_usd as equity FROM metrics_snapshots WHERE bot_id = ? ORDER BY timestamp DESC LIMIT ?'
      : 'SELECT timestamp, equity_usd as equity FROM metrics_snapshots WHERE bot_id IS NULL ORDER BY timestamp DESC LIMIT ?';
    const params = botId ? [botId, limit] : [limit];
    const rows = db.prepare(query).all(...params) as any[];
    return rows.reverse();
  }

  getLatest(botId: string | null): MetricsSnapshot | null {
    const db = getDatabase();
    const query = botId
      ? 'SELECT * FROM metrics_snapshots WHERE bot_id = ? ORDER BY timestamp DESC LIMIT 1'
      : 'SELECT * FROM metrics_snapshots WHERE bot_id IS NULL ORDER BY timestamp DESC LIMIT 1';
    const row = botId
      ? db.prepare(query).get(botId) as any
      : db.prepare(query).get() as any;
    return row ? this.rowToSnapshot(row) : null;
  }

  pruneOlderThan(daysOld: number): void {
    const db = getDatabase();
    const cutoff = Date.now() - daysOld * 24 * 60 * 60 * 1000;
    db.prepare('DELETE FROM metrics_snapshots WHERE timestamp < ?').run(cutoff);
  }

  private rowToSnapshot(row: any): MetricsSnapshot {
    return {
      id: row.id,
      botId: row.bot_id,
      equityUsd: row.equity_usd,
      realizedPnl: row.realized_pnl,
      unrealizedPnl: row.unrealized_pnl,
      drawdownPct: row.drawdown_pct,
      winCount: row.win_count,
      lossCount: row.loss_count,
      totalTrades: row.total_trades,
      sharpeRatio: row.sharpe_ratio,
      timestamp: row.timestamp,
    };
  }
}
