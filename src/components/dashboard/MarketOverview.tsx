'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { formatUsd } from '@/lib/utils';
import { DEFAULT_PAIRS } from '@/lib/constants';

export default function MarketOverview() {
  const { prices, selectedPair, setSelectedPair, setPrice } = useAppStore();

  // Fetch prices on mount and every 5 seconds
  useEffect(() => {
    async function fetchPrices() {
      try {
        const res = await fetch('/api/market/prices');
        const data = await res.json();
        for (const [pair, price] of Object.entries(data)) {
          if (typeof price === 'number') setPrice(pair, price);
        }
      } catch {
        // Silently fail — SSE will also deliver prices
      }
    }

    fetchPrices();
    const interval = setInterval(fetchPrices, 5_000);
    return () => clearInterval(interval);
  }, [setPrice]);

  return (
    <div className="glass-card p-4">
      <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
        Markets
      </h3>
      <div className="space-y-2">
        {DEFAULT_PAIRS.map((pair) => {
          const price = prices[pair];
          const isSelected = pair === selectedPair;

          return (
            <button
              key={pair}
              onClick={() => setSelectedPair(pair)}
              className="w-full flex items-center justify-between p-3 rounded-lg transition"
              style={{
                background: isSelected ? 'rgba(41, 98, 255, 0.1)' : 'var(--bg)',
                border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
              }}
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  {pair.replace('-PERP', '')}
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded"
                  style={{ background: 'rgba(132, 142, 156, 0.1)', color: 'var(--text-secondary)' }}>
                  PERP
                </span>
              </div>
              <span className="text-sm font-mono" style={{ color: 'var(--text-primary)' }}>
                {price ? formatUsd(price) : 'Loading...'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
