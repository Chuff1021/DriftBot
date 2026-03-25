import { getDatabase } from './database';
import type { Trade } from '@/lib/types';

export class TradeStore {
  record(trade: Trade): void {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO trades (id, bot_id, pair, venue, side, action, size, price, notional_usd, fee_usd, realized_pnl, cumulative_pnl, balance_after, tx_signature, strategy, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      trade.id, trade.botId, trade.pair, trade.venue, trade.side,
      trade.action, trade.size, trade.price, trade.notionalUsd,
      trade.feeUsd, trade.realizedPnl, trade.cumulativePnl,
      trade.balanceAfter, trade.txSignature ?? null, trade.strategy,
      trade.timestamp
    );
  }

  getByBot(botId: string, limit: number = 100): Trade[] {
    const db = getDatabase();
    const rows = db.prepare(
      'SELECT * FROM trades WHERE bot_id = ? ORDER BY timestamp DESC LIMIT ?'
    ).all(botId, limit) as any[];
    return rows.map((r) => this.rowToTrade(r));
  }

  getAll(limit: number = 200): Trade[] {
    const db = getDatabase();
    const rows = db.prepare(
      'SELECT * FROM trades ORDER BY timestamp DESC LIMIT ?'
    ).all(limit) as any[];
    return rows.map((r) => this.rowToTrade(r));
  }

  getRecent(limit: number = 20): Trade[] {
    return this.getAll(limit);
  }

  getTotalPnlByBot(botId: string): number {
    const db = getDatabase();
    const row = db.prepare(
      'SELECT SUM(realized_pnl) as total FROM trades WHERE bot_id = ?'
    ).get(botId) as any;
    return row?.total ?? 0;
  }

  getWinLossByBot(botId: string): { wins: number; losses: number } {
    const db = getDatabase();
    const wins = db.prepare(
      "SELECT COUNT(*) as count FROM trades WHERE bot_id = ? AND action = 'close' AND realized_pnl > 0"
    ).get(botId) as any;
    const losses = db.prepare(
      "SELECT COUNT(*) as count FROM trades WHERE bot_id = ? AND action = 'close' AND realized_pnl <= 0"
    ).get(botId) as any;
    return { wins: wins?.count ?? 0, losses: losses?.count ?? 0 };
  }

  getTradeCount(botId?: string): number {
    const db = getDatabase();
    if (botId) {
      const row = db.prepare('SELECT COUNT(*) as count FROM trades WHERE bot_id = ?').get(botId) as any;
      return row?.count ?? 0;
    }
    const row = db.prepare('SELECT COUNT(*) as count FROM trades').get() as any;
    return row?.count ?? 0;
  }

  private rowToTrade(row: any): Trade {
    return {
      id: row.id,
      botId: row.bot_id,
      pair: row.pair,
      venue: row.venue,
      side: row.side,
      action: row.action,
      size: row.size,
      price: row.price,
      notionalUsd: row.notional_usd,
      feeUsd: row.fee_usd,
      realizedPnl: row.realized_pnl,
      cumulativePnl: row.cumulative_pnl,
      balanceAfter: row.balance_after,
      txSignature: row.tx_signature,
      strategy: row.strategy,
      timestamp: row.timestamp,
    };
  }
}
