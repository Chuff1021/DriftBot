import type { Candle, BollingerPoint } from '@/lib/types';

/**
 * Bollinger Bands
 *
 * Middle = SMA(period)
 * Upper = Middle + (stdDev * multiplier)
 * Lower = Middle - (stdDev * multiplier)
 *
 * Default: period=20, stdDevMultiplier=2
 */
export function computeBollingerBands(
  candles: Candle[],
  period: number = 20,
  stdDevMultiplier: number = 2
): BollingerPoint[] {
  if (period <= 0 || candles.length < period) return [];

  const results: BollingerPoint[] = [];

  for (let i = period - 1; i < candles.length; i++) {
    const window = candles.slice(i - period + 1, i + 1);
    const closes = window.map((c) => c.close);

    const mean = closes.reduce((s, v) => s + v, 0) / period;

    const variance = closes.reduce((s, v) => s + (v - mean) ** 2, 0) / period;
    const stdDev = Math.sqrt(variance);

    results.push({
      timestamp: candles[i].timestamp,
      upper: mean + stdDev * stdDevMultiplier,
      middle: mean,
      lower: mean - stdDev * stdDevMultiplier,
    });
  }

  return results;
}
