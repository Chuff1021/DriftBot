'use client';

import { useState } from 'react';
import { DEFAULT_RISK_LIMITS } from '@/lib/constants';

export default function SettingsPage() {
  const [mode, setMode] = useState<'paper' | 'live'>('paper');
  const [rpcUrl, setRpcUrl] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Configure your trading engine</p>
      </div>

      {/* Trading Mode */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Trading Mode</h3>
        <div className="flex gap-3">
          <button
            onClick={() => setMode('paper')}
            className="flex-1 p-4 rounded-xl transition text-left"
            style={{
              background: mode === 'paper' ? 'rgba(240, 185, 11, 0.1)' : 'var(--bg)',
              border: `1px solid ${mode === 'paper' ? 'var(--warning)' : 'var(--border)'}`,
            }}
          >
            <div className="text-sm font-semibold" style={{ color: mode === 'paper' ? 'var(--warning)' : 'var(--text-primary)' }}>
              Paper Trading
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              Simulated trades, no real money. Perfect for testing strategies.
            </div>
          </button>
          <button
            onClick={() => setMode('live')}
            className="flex-1 p-4 rounded-xl transition text-left"
            style={{
              background: mode === 'live' ? 'rgba(0, 192, 118, 0.1)' : 'var(--bg)',
              border: `1px solid ${mode === 'live' ? 'var(--profit)' : 'var(--border)'}`,
            }}
          >
            <div className="text-sm font-semibold" style={{ color: mode === 'live' ? 'var(--profit)' : 'var(--text-primary)' }}>
              Live Trading
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              Real trades on Drift Protocol. Requires funded wallet.
            </div>
          </button>
        </div>
      </div>

      {/* RPC Configuration */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Solana RPC</h3>
        <div>
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>RPC URL</label>
          <input
            type="text"
            value={rpcUrl}
            onChange={(e) => setRpcUrl(e.target.value)}
            placeholder="https://api.mainnet-beta.solana.com"
            className="w-full px-4 py-3 rounded-xl text-sm outline-none"
            style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          />
          <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
            For better performance, use a dedicated RPC (Helius, QuickNode, etc.)
          </p>
        </div>
      </div>

      {/* Risk Limits */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Risk Limits</h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between py-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Max Position Size</span>
            <span style={{ color: 'var(--text-primary)' }}>${DEFAULT_RISK_LIMITS.maxPositionSizeUsd}</span>
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Max Risk Per Trade</span>
            <span style={{ color: 'var(--text-primary)' }}>{DEFAULT_RISK_LIMITS.maxRiskPerTrade * 100}%</span>
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Max Concurrent Positions</span>
            <span style={{ color: 'var(--text-primary)' }}>{DEFAULT_RISK_LIMITS.maxConcurrentPositions}</span>
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Max Daily Loss</span>
            <span style={{ color: 'var(--loss)' }}>${DEFAULT_RISK_LIMITS.maxDailyLossUsd}</span>
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Max Drawdown</span>
            <span style={{ color: 'var(--loss)' }}>{DEFAULT_RISK_LIMITS.maxDrawdownPct * 100}%</span>
          </div>
          <div className="flex justify-between py-2">
            <span style={{ color: 'var(--text-secondary)' }}>Max Leverage</span>
            <span style={{ color: 'var(--text-primary)' }}>{DEFAULT_RISK_LIMITS.maxLeverage}x</span>
          </div>
        </div>
      </div>

      {/* Engine Controls */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Engine Controls</h3>
        <div className="flex gap-3">
          <button
            onClick={async () => { await fetch('/api/engine/start', { method: 'POST' }); }}
            className="px-4 py-2.5 rounded-xl font-medium text-sm transition"
            style={{ background: 'var(--profit)', color: '#fff' }}
          >
            Start Engine
          </button>
          <button
            onClick={async () => { await fetch('/api/engine/stop', { method: 'POST' }); }}
            className="px-4 py-2.5 rounded-xl font-medium text-sm transition"
            style={{ background: 'rgba(246, 70, 93, 0.1)', color: 'var(--loss)', border: '1px solid var(--loss)' }}
          >
            Stop Engine
          </button>
        </div>
      </div>

      <button
        onClick={handleSave}
        className="w-full py-3 rounded-xl font-medium text-sm transition"
        style={{ background: 'var(--primary)', color: '#fff' }}
      >
        {saved ? '✓ Saved' : 'Save Settings'}
      </button>
    </div>
  );
}
