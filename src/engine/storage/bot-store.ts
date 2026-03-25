import { getDatabase } from './database';
import type { BotConfig, BotStatus, StrategyParams } from '@/lib/types';

export class BotStore {
  create(bot: BotConfig): void {
    const db = getDatabase();
    db.prepare(`
      INSERT INTO bots (id, name, strategy, pair, venue, status, config_json, capital, leverage, created_at, updated_at, started_at, stopped_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      bot.id, bot.name, bot.strategy, bot.pair, bot.venue, bot.status,
      JSON.stringify(bot.strategyConfig), bot.capital, bot.leverage,
      bot.createdAt, bot.updatedAt, bot.startedAt ?? null, bot.stoppedAt ?? null
    );
  }

  getById(id: string): BotConfig | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM bots WHERE id = ?').get(id) as any;
    return row ? this.rowToBot(row) : null;
  }

  getAll(): BotConfig[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM bots ORDER BY created_at DESC').all() as any[];
    return rows.map((r) => this.rowToBot(r));
  }

  getByStatus(status: BotStatus): BotConfig[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM bots WHERE status = ? ORDER BY created_at DESC').all(status) as any[];
    return rows.map((r) => this.rowToBot(r));
  }

  updateStatus(id: string, status: BotStatus): void {
    const db = getDatabase();
    const now = Date.now();
    const updates: Record<string, any> = { status, updated_at: now };
    if (status === 'running') updates.started_at = now;
    if (status === 'stopped') updates.stopped_at = now;

    db.prepare(`
      UPDATE bots SET status = ?, updated_at = ?,
        started_at = COALESCE(?, started_at),
        stopped_at = COALESCE(?, stopped_at)
      WHERE id = ?
    `).run(status, now, updates.started_at ?? null, updates.stopped_at ?? null, id);
  }

  update(id: string, updates: Partial<BotConfig>): void {
    const db = getDatabase();
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) { fields.push('name = ?'); values.push(updates.name); }
    if (updates.capital !== undefined) { fields.push('capital = ?'); values.push(updates.capital); }
    if (updates.leverage !== undefined) { fields.push('leverage = ?'); values.push(updates.leverage); }
    if (updates.strategyConfig !== undefined) { fields.push('config_json = ?'); values.push(JSON.stringify(updates.strategyConfig)); }
    if (updates.status !== undefined) { fields.push('status = ?'); values.push(updates.status); }

    fields.push('updated_at = ?');
    values.push(Date.now());
    values.push(id);

    db.prepare(`UPDATE bots SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  }

  delete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM trades WHERE bot_id = ?').run(id);
    db.prepare('DELETE FROM positions WHERE bot_id = ?').run(id);
    db.prepare('DELETE FROM metrics_snapshots WHERE bot_id = ?').run(id);
    db.prepare('DELETE FROM bots WHERE id = ?').run(id);
  }

  private rowToBot(row: any): BotConfig {
    return {
      id: row.id,
      name: row.name,
      strategy: row.strategy,
      pair: row.pair,
      venue: row.venue,
      status: row.status,
      capital: row.capital,
      leverage: row.leverage,
      strategyConfig: JSON.parse(row.config_json),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      startedAt: row.started_at,
      stoppedAt: row.stopped_at,
    };
  }
}
