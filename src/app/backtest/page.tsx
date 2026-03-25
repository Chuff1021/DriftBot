'use client';

import { useState } from 'react';
import { STRATEGY_META, TRADING_PAIRS } from '@/lib/constants';
import { formatUsd, formatPercent } from '@/lib/utils';
import type { StrategyType } from '@/lib/types';

export default function BacktestPage() {
  const [strategy, setStrategy] = useState<StrategyType>('momentum');
  const [pair, setPair] = useState('SOL-PERP');
  const [days, setDays] = useState(30);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<any>(null);

  const runBacktest = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategy, pair, days }),
      });
      const data = await res.json();
      setResults(data);
    } catch (err) {
      console.error('Backtest failed:', err);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Backtest</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Test strategies against historical data
        </p>
      </div>

      {/* Configuration */}
      <div className="glass-card p-5 max-w-xl">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Configuration</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Strategy</label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as StrategyType)}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              {(Object.entries(STRATEGY_META) as [StrategyType, any][]).map(([key, meta]) => (
                <option key={key} value={key}>{meta.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Trading Pair</label>
            <select
              value={pair}
              onChange={(e) => setPair(e.target.value)}
              className="w-full px-4 py-3 rounded-xl text-sm outline-none"
              style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              {TRADING_PAIRS.map((p) => (
                <option key={p.symbol} value={p.symbol}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Period: {days} days</label>
            <input
              type="range"
              min={7}
              max={90}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <button
            onClick={runBacktest}
            disabled={running}
            className="w-full py-3 rounded-xl font-medium text-sm transition"
            style={{ background: 'var(--primary)', color: '#fff', opacity: running ? 0.6 : 1 }}
          >
            {running ? 'Running Backtest...' : 'Run Backtest'}
          </button>
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="glass-card p-5 animate-slide-up">
          <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Results</h3>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <ResultStat label="Total Return" value={formatPercent(results.totalReturn)} color={results.totalReturn >= 0 ? 'var(--profit)' : 'var(--loss)'} />
            <ResultStat label="Win Rate" value={`${(results.winRate * 100).toFixed(1)}%`} color={results.winRate > 0.5 ? 'var(--profit)' : 'var(--loss)'} />
            <ResultStat label="Max Drawdown" value={formatPercent(-results.maxDrawdown)} color="var(--loss)" />
            <ResultStat label="Total Trades" value={String(results.totalTrades)} />
          </div>

          {results.sharpeRatio !== null && (
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Sharpe Ratio: {results.sharpeRatio.toFixed(2)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ResultStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="p-3 rounded-xl" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
      <div className="text-xs mb-1" style={{ color: 'var(--text-secondary)' }}>{label}</div>
      <div className="text-lg font-bold" style={{ color: color ?? 'var(--text-primary)' }}>{value}</div>
    </div>
  );
}
