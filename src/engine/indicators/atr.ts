import type { Candle, IndicatorPoint } from '@/lib/types';

/**
 * Average True Range (ATR)
 * Measures market volatility using the greatest of:
 *   - Current High - Current Low
 *   - |Current High - Previous Close|
 *   - |Current Low - Previous Close|
 * Smoothed with Wilder's method.
 */
export function computeATR(candles: Candle[], period: number = 14): IndicatorPoint[] {
  if (period <= 0 || candles.length <= period) return [];

  const results: IndicatorPoint[] = [];

  // Calculate True Range for each candle (starting from index 1)
  const trueRanges: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevClose = candles[i - 1].close;

    const tr = Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    );
    trueRanges.push(tr);
  }

  // First ATR is SMA of first `period` true ranges
  let atr = trueRanges.slice(0, period).reduce((s, v) => s + v, 0) / period;
  results.push({ timestamp: candles[period].timestamp, value: atr });

  // Subsequent ATR values using Wilder's smoothing
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
    results.push({ timestamp: candles[i + 1].timestamp, value: atr });
  }

  return results;
}
