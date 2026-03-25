'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

const STEPS = [
  {
    title: 'Install a Solana Wallet',
    description: 'You need a Solana wallet to interact with Drift Protocol.',
    content: (
      <div className="space-y-3">
        <a href="https://phantom.app" target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 p-4 rounded-xl transition"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
            style={{ background: 'rgba(171, 154, 255, 0.1)' }}>👻</div>
          <div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Phantom</div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Most popular Solana wallet</div>
          </div>
        </a>
        <a href="https://solflare.com" target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-3 p-4 rounded-xl transition"
          style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
            style={{ background: 'rgba(255, 166, 0, 0.1)' }}>🌞</div>
          <div>
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Solflare</div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>Feature-rich Solana wallet</div>
          </div>
        </a>
      </div>
    ),
  },
  {
    title: 'Fund Your Wallet',
    description: 'You need SOL for gas fees and USDC for trading.',
    content: (
      <div className="space-y-4">
        <div className="p-4 rounded-xl" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
          <div className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Required Funds</div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>SOL (gas fees)</span>
              <span style={{ color: 'var(--text-primary)' }}>~0.1 SOL (~$15)</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>USDC (trading capital)</span>
              <span style={{ color: 'var(--text-primary)' }}>$1,000</span>
            </div>
          </div>
        </div>
        <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
          Buy SOL and USDC from a centralized exchange (Coinbase, Kraken, etc.) and send to your wallet address.
        </div>
      </div>
    ),
  },
  {
    title: 'Deposit to Drift',
    description: 'Deposit USDC as collateral on Drift Protocol.',
    content: (
      <div className="space-y-4">
        <div className="p-4 rounded-xl" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
          <div className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Steps</div>
          <ol className="space-y-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <li>1. Go to <strong style={{ color: 'var(--text-primary)' }}>app.drift.trade</strong></li>
            <li>2. Connect your Phantom/Solflare wallet</li>
            <li>3. Click &quot;Deposit&quot; and deposit USDC</li>
            <li>4. Your collateral is now ready for trading</li>
          </ol>
        </div>
        <div className="text-xs" style={{ color: 'var(--warning)' }}>
          Start with paper trading mode to test strategies before depositing real funds.
        </div>
      </div>
    ),
  },
  {
    title: 'Start Trading',
    description: 'Create your first bot and start automated trading.',
    content: (
      <div className="space-y-4">
        <div className="p-4 rounded-xl" style={{ background: 'rgba(0, 192, 118, 0.05)', border: '1px solid rgba(0, 192, 118, 0.2)' }}>
          <div className="text-sm font-semibold mb-2" style={{ color: 'var(--profit)' }}>You&apos;re all set!</div>
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            DriftBot starts in paper trading mode by default. You can create bots,
            test strategies, and switch to live trading when you&apos;re confident.
          </div>
        </div>
      </div>
    ),
  },
];

export default function SetupPage() {
  const [step, setStep] = useState(0);
  const router = useRouter();

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Wallet Setup</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Get ready to trade on Drift Protocol
        </p>
      </div>

      {/* Progress */}
      <div className="flex justify-center gap-2">
        {STEPS.map((_, i) => (
          <div
            key={i}
            className="h-1.5 rounded-full transition-all"
            style={{
              width: step === i ? '32px' : '12px',
              background: step >= i ? 'var(--primary)' : 'var(--border)',
            }}
          />
        ))}
      </div>

      {/* Current Step */}
      <div className="glass-card p-6 animate-slide-up">
        <div className="text-xs font-medium mb-1" style={{ color: 'var(--primary)' }}>
          Step {step + 1} of {STEPS.length}
        </div>
        <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
          {STEPS[step].title}
        </h2>
        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
          {STEPS[step].description}
        </p>
        {STEPS[step].content}
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 0 && (
          <button onClick={() => setStep(step - 1)}
            className="flex-1 py-3 rounded-xl font-medium text-sm transition"
            style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            ← Back
          </button>
        )}
        {step < STEPS.length - 1 ? (
          <button onClick={() => setStep(step + 1)}
            className="flex-1 py-3 rounded-xl font-medium text-sm transition"
            style={{ background: 'var(--primary)', color: '#fff' }}>
            Next →
          </button>
        ) : (
          <button onClick={() => router.push('/dashboard')}
            className="flex-1 py-3 rounded-xl font-medium text-sm transition"
            style={{ background: 'var(--profit)', color: '#fff' }}>
            Go to Dashboard
          </button>
        )}
      </div>

      <button onClick={() => router.push('/dashboard')}
        className="w-full text-xs text-center" style={{ color: 'var(--text-secondary)' }}>
        Skip setup (use paper trading)
      </button>
    </div>
  );
}
