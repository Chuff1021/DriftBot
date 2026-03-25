import Database from 'better-sqlite3';
import path from 'path';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (db) return db;

  const dbPath = path.join(process.cwd(), '.runtime', 'driftbot.db');

  // Ensure .runtime directory exists
  const fs = require('fs');
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  runMigrations(db);
  return db;
}

function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS bots (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      strategy TEXT NOT NULL,
      pair TEXT NOT NULL,
      venue TEXT NOT NULL DEFAULT 'paper',
      status TEXT NOT NULL DEFAULT 'stopped',
      config_json TEXT NOT NULL,
      capital REAL NOT NULL,
      leverage REAL NOT NULL DEFAULT 1.0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      started_at INTEGER,
      stopped_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS trades (
      id TEXT PRIMARY KEY,
      bot_id TEXT NOT NULL REFERENCES bots(id),
      pair TEXT NOT NULL,
      venue TEXT NOT NULL,
      side TEXT NOT NULL,
      action TEXT NOT NULL,
      size REAL NOT NULL,
      price REAL NOT NULL,
      notional_usd REAL NOT NULL,
      fee_usd REAL NOT NULL DEFAULT 0,
      realized_pnl REAL NOT NULL DEFAULT 0,
      cumulative_pnl REAL NOT NULL DEFAULT 0,
      balance_after REAL NOT NULL,
      tx_signature TEXT,
      strategy TEXT NOT NULL,
      timestamp INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_trades_bot ON trades(bot_id, timestamp);
    CREATE INDEX IF NOT EXISTS idx_trades_time ON trades(timestamp);

    CREATE TABLE IF NOT EXISTS positions (
      id TEXT PRIMARY KEY,
      bot_id TEXT NOT NULL REFERENCES bots(id),
      pair TEXT NOT NULL,
      venue TEXT NOT NULL,
      side TEXT NOT NULL,
      size REAL NOT NULL,
      entry_price REAL NOT NULL,
      mark_price REAL NOT NULL,
      unrealized_pnl REAL NOT NULL DEFAULT 0,
      leverage REAL NOT NULL DEFAULT 1.0,
      stop_loss REAL,
      take_profit REAL,
      opened_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_positions_bot ON positions(bot_id);

    CREATE TABLE IF NOT EXISTS metrics_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bot_id TEXT REFERENCES bots(id),
      equity_usd REAL NOT NULL,
      realized_pnl REAL NOT NULL,
      unrealized_pnl REAL NOT NULL,
      drawdown_pct REAL NOT NULL,
      win_count INTEGER NOT NULL DEFAULT 0,
      loss_count INTEGER NOT NULL DEFAULT 0,
      total_trades INTEGER NOT NULL DEFAULT 0,
      sharpe_ratio REAL,
      timestamp INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_metrics_time ON metrics_snapshots(bot_id, timestamp);

    CREATE TABLE IF NOT EXISTS backtest_results (
      id TEXT PRIMARY KEY,
      strategy TEXT NOT NULL,
      pair TEXT NOT NULL,
      start_date INTEGER NOT NULL,
      end_date INTEGER NOT NULL,
      config_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      total_return REAL NOT NULL,
      sharpe_ratio REAL,
      max_drawdown REAL,
      win_rate REAL,
      total_trades INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}
