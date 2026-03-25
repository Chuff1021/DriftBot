import type { Candle, MACDPoint } from '@/lib/types';

/**
 * MACD (Moving Average Convergence Divergence)
 *
 * MACD Line = EMA(fast) - EMA(slow)
 * Signal Line = EMA(MACD Line, signal period)
 * Histogram = MACD Line - Signal Line
 *
 * Default: fast=12, slow=26, signal=9
 */
export function computeMACD(
  candles: Candle[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): MACDPoint[] {
  if (candles.length < slowPeriod + signalPeriod) return [];

  const closes = candles.map((c) => c.close);

  // Compute fast and slow EMA on close prices
  const fastEma = emaValues(closes, fastPeriod);
  const slowEma = emaValues(closes, slowPeriod);

  // MACD line = fastEMA - slowEMA
  // Align: slowEma starts at index (slowPeriod-1), fastEma at (fastPeriod-1)
  // So MACD starts at (slowPeriod-1)
  const offset = slowPeriod - fastPeriod;
  const macdLine: number[] = [];
  for (let i = 0; i < slowEma.length; i++) {
    macdLine.push(fastEma[i + offset] - slowEma[i]);
  }

  // Signal line = EMA of MACD line
  const signalLine = emaValues(macdLine, signalPeriod);

  // Build results starting where signal line starts
  const signalOffset = signalPeriod - 1;
  const results: MACDPoint[] = [];

  for (let i = 0; i < signalLine.length; i++) {
    const macdIdx = i + signalOffset;
    const candleIdx = macdIdx + (slowPeriod - 1);
    const macd = macdLine[macdIdx];
    const signal = signalLine[i];

    results.push({
      timestamp: candles[candleIdx].timestamp,
      macd,
      signal,
      histogram: macd - signal,
    });
  }

  return results;
}

function emaValues(values: number[], period: number): number[] {
  if (values.length < period) return [];

  const k = 2 / (period + 1);
  const result: number[] = [];

  // Seed with SMA
  let ema = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
  result.push(ema);

  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    result.push(ema);
  }

  return result;
}
