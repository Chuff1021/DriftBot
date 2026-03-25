'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { STRATEGY_META, TRADING_PAIRS, DEFAULT_MOMENTUM_PARAMS, DEFAULT_GRID_PARAMS, DEFAULT_MEAN_REVERSION_PARAMS, DEFAULT_DCA_PARAMS, DEFAULT_FUNDING_ARB_PARAMS } from '@/lib/constants';
import type { StrategyType } from '@/lib/types';

const STRATEGY_DEFAULTS: Record<StrategyType, any> = {
  momentum: DEFAULT_MOMENTUM_PARAMS,
  grid: DEFAULT_GRID_PARAMS,
  mean_reversion: DEFAULT_MEAN_REVERSION_PARAMS,
  dca: DEFAULT_DCA_PARAMS,
  funding_arb: DEFAULT_FUNDING_ARB_PARAMS,
};

export default function BotWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState('');
  const [strategy, setStrategy] = useState<StrategyType>('momentum');
  const [pair, setPair] = useState('SOL-PERP');
  const [capital, setCapital] = useState(100);
  const [leverage, setLeverage] = useState(2);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const res = await fetch('/api/bots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name || `${STRATEGY_META[strategy].name} Bot`,
          strategy,
          pair,
          venue: 'paper',
          capital,
          leverage,
          strategyConfig: STRATEGY_DEFAULTS[strategy],
        }),
      });
      const bot = await res.json();
      // Auto-start the engine and the bot
      await fetch('/api/engine/start', { method: 'POST' });
      await fetch(`/api/bots/${bot.id}/start`, { method: 'POST' });
      router.push(`/bots/${bot.id}`);
    } catch (error) {
      console.error('Failed to create bot:', error);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Progress Steps */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition"
              style={{
                background: step >= s ? 'var(--primary)' : 'var(--bg-card)',
                color: step >= s ? '#fff' : 'var(--text-secondary)',
                border: `1px solid ${step >= s ? 'var(--primary)' : 'var(--border)'}`,
              }}
            >
              {s}
            </div>
            {s < 4 && (
              <div className="w-12 h-0.5" style={{ background: step > s ? 'var(--primary)' : 'var(--border)' }} />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Choose Strategy */}
      {step === 1 && (
        <div className="animate-slide-up">
          <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Choose Strategy</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Select the trading strategy for your bot</p>

          <div className="grid grid-cols-1 gap-3">
            {(Object.entries(STRATEGY_META) as [StrategyType, typeof STRATEGY_META[StrategyType]][]).map(([key, meta]) => (
              <button
                key={key}
                onClick={() => setStrategy(key)}
                className="text-left p-4 rounded-xl transition"
                style={{
                  background: strategy === key ? 'rgba(41, 98, 255, 0.1)' : 'var(--bg-card)',
                  border: `1px solid ${strategy === key ? 'var(--primary)' : 'var(--border)'}`,
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{meta.name}</div>
                    <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{meta.description}</div>
                  </div>
                  <div className="text-right ml-4">
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Risk: {meta.riskLevel}</div>
                    <div className="text-xs" style={{ color: 'var(--profit)' }}>Win: {meta.expectedWinRate}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <button onClick={() => setStep(2)} className="w-full mt-6 py-3 rounded-xl font-medium text-sm transition"
            style={{ background: 'var(--primary)', color: '#fff' }}>
            Next: Select Pair →
          </button>
        </div>
      )}

      {/* Step 2: Select Pair */}
      {step === 2 && (
        <div className="animate-slide-up">
          <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Select Trading Pair</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Choose which perpetual market to trade</p>

          <div className="grid grid-cols-2 gap-3">
            {TRADING_PAIRS.map((p) => (
              <button
                key={p.symbol}
                onClick={() => setPair(p.symbol)}
                className="p-4 rounded-xl transition text-left"
                style={{
                  background: pair === p.symbol ? 'rgba(41, 98, 255, 0.1)' : 'var(--bg-card)',
                  border: `1px solid ${pair === p.symbol ? 'var(--primary)' : 'var(--border)'}`,
                }}
              >
                <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{p.symbol.replace('-PERP', '')}</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>{p.label}</div>
              </button>
            ))}
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl font-medium text-sm transition"
              style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
              ← Back
            </button>
            <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl font-medium text-sm transition"
              style={{ background: 'var(--primary)', color: '#fff' }}>
              Next: Configure →
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Risk Configuration */}
      {step === 3 && (
        <div className="animate-slide-up">
          <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Configure Risk</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Set capital allocation and leverage</p>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Bot Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`${STRATEGY_META[strategy].name} Bot`}
                className="w-full px-4 py-3 rounded-xl text-sm outline-none transition"
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Capital Allocation: ${capital}
              </label>
              <input
                type="range"
                min={20}
                max={500}
                step={10}
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                <span>$20</span>
                <span>$500</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Leverage: {leverage}x
              </label>
              <input
                type="range"
                min={1}
                max={5}
                step={0.5}
                value={leverage}
                onChange={(e) => setLeverage(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
              <div className="flex justify-between text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                <span>1x</span>
                <span>5x</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(2)} className="flex-1 py-3 rounded-xl font-medium text-sm transition"
              style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
              ← Back
            </button>
            <button onClick={() => setStep(4)} className="flex-1 py-3 rounded-xl font-medium text-sm transition"
              style={{ background: 'var(--primary)', color: '#fff' }}>
              Next: Review →
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Review & Deploy */}
      {step === 4 && (
        <div className="animate-slide-up">
          <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>Review & Deploy</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>Confirm your bot configuration</p>

          <div className="glass-card p-5 space-y-4">
            <ReviewRow label="Name" value={name || `${STRATEGY_META[strategy].name} Bot`} />
            <ReviewRow label="Strategy" value={STRATEGY_META[strategy].name} />
            <ReviewRow label="Pair" value={pair} />
            <ReviewRow label="Capital" value={`$${capital}`} />
            <ReviewRow label="Leverage" value={`${leverage}x`} />
            <ReviewRow label="Mode" value="Paper Trading" highlight />
          </div>

          <div className="flex gap-3 mt-6">
            <button onClick={() => setStep(3)} className="flex-1 py-3 rounded-xl font-medium text-sm transition"
              style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
              ← Back
            </button>
            <button
              onClick={handleCreate}
              disabled={creating}
              className="flex-1 py-3 rounded-xl font-medium text-sm transition"
              style={{ background: 'var(--profit)', color: '#fff', opacity: creating ? 0.6 : 1 }}
            >
              {creating ? 'Creating...' : '🚀 Deploy Bot'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
      <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span className="text-sm font-medium" style={{ color: highlight ? 'var(--warning)' : 'var(--text-primary)' }}>
        {value}
      </span>
    </div>
  );
}
