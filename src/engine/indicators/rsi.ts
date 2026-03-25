import type { Candle, IndicatorPoint } from '@/lib/types';

/**
 * Relative Strength Index (RSI)
 * Uses Wilder's smoothing method (exponential moving average of gains/losses)
 */
export function computeRSI(candles: Candle[], period: number = 14): IndicatorPoint[] {
  if (period <= 0 || candles.length <= period) return [];

  const results: IndicatorPoint[] = [];

  // Calculate price changes
  const changes: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    changes.push(candles[i].close - candles[i - 1].close);
  }

  // Separate gains and losses
  const gains = changes.map((c) => Math.max(c, 0));
  const losses = changes.map((c) => Math.max(-c, 0));

  // Initial average gain/loss (SMA of first `period` values)
  let avgGain = gains.slice(0, period).reduce((s, v) => s + v, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((s, v) => s + v, 0) / period;

  // First RSI value
  const rsi0 = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  results.push({ timestamp: candles[period].timestamp, value: rsi0 });

  // Subsequent values using Wilder's smoothing
  for (let i = period; i < changes.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;

    const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    results.push({ timestamp: candles[i + 1].timestamp, value: rsi });
  }

  return results;
}
