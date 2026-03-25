import type { Candle, IndicatorPoint } from '@/lib/types';

/**
 * Exponential Moving Average (EMA)
 * Uses the standard smoothing formula: EMA = price * k + prevEMA * (1 - k)
 * where k = 2 / (period + 1)
 */
export function computeEMA(candles: Candle[], period: number): IndicatorPoint[] {
  if (period <= 0 || candles.length < period) return [];

  const k = 2 / (period + 1);
  const results: IndicatorPoint[] = [];

  // Seed with SMA of first `period` candles
  let ema = candles.slice(0, period).reduce((sum, c) => sum + c.close, 0) / period;
  results.push({ timestamp: candles[period - 1].timestamp, value: ema });

  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    results.push({ timestamp: candles[i].timestamp, value: ema });
  }

  return results;
}

/**
 * Simple Moving Average (SMA)
 */
export function computeSMA(candles: Candle[], period: number): IndicatorPoint[] {
  if (period <= 0 || candles.length < period) return [];

  const results: IndicatorPoint[] = [];
  let sum = candles.slice(0, period).reduce((s, c) => s + c.close, 0);
  results.push({ timestamp: candles[period - 1].timestamp, value: sum / period });

  for (let i = period; i < candles.length; i++) {
    sum += candles[i].close - candles[i - period].close;
    results.push({ timestamp: candles[i].timestamp, value: sum / period });
  }

  return results;
}

/**
 * EMA computed on raw values (not candle close prices)
 */
export function emaFromValues(values: number[], period: number): number[] {
  if (period <= 0 || values.length < period) return [];

  const k = 2 / (period + 1);
  const results: number[] = [];

  let ema = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
  results.push(ema);

  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    results.push(ema);
  }

  return results;
}
