import type { Candle, IndicatorPoint } from '@/lib/types';

/**
 * Average Directional Index (ADX)
 *
 * Measures trend strength (not direction).
 * ADX > 25-30 = strong trend, ADX < 20 = weak/no trend.
 *
 * Steps:
 * 1. Calculate +DM and -DM (directional movement)
 * 2. Smooth with Wilder's method
 * 3. Calculate +DI and -DI
 * 4. Calculate DX = |+DI - -DI| / (+DI + -DI)
 * 5. ADX = Wilder's smoothed DX
 */
export function computeADX(candles: Candle[], period: number = 14): IndicatorPoint[] {
  if (period <= 0 || candles.length < period * 2 + 1) return [];

  const results: IndicatorPoint[] = [];

  // Step 1: Calculate True Range, +DM, -DM
  const trueRanges: number[] = [];
  const plusDMs: number[] = [];
  const minusDMs: number[] = [];

  for (let i = 1; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const prevHigh = candles[i - 1].high;
    const prevLow = candles[i - 1].low;
    const prevClose = candles[i - 1].close;

    // True Range
    trueRanges.push(Math.max(
      high - low,
      Math.abs(high - prevClose),
      Math.abs(low - prevClose)
    ));

    // Directional Movement
    const upMove = high - prevHigh;
    const downMove = prevLow - low;

    plusDMs.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDMs.push(downMove > upMove && downMove > 0 ? downMove : 0);
  }

  // Step 2: Wilder's smoothing for TR, +DM, -DM
  let smoothTR = trueRanges.slice(0, period).reduce((s, v) => s + v, 0);
  let smoothPlusDM = plusDMs.slice(0, period).reduce((s, v) => s + v, 0);
  let smoothMinusDM = minusDMs.slice(0, period).reduce((s, v) => s + v, 0);

  // Step 3: Calculate DX values
  const dxValues: number[] = [];

  for (let i = period; i < trueRanges.length; i++) {
    if (i > period) {
      smoothTR = smoothTR - smoothTR / period + trueRanges[i];
      smoothPlusDM = smoothPlusDM - smoothPlusDM / period + plusDMs[i];
      smoothMinusDM = smoothMinusDM - smoothMinusDM / period + minusDMs[i];
    }

    const plusDI = smoothTR === 0 ? 0 : (smoothPlusDM / smoothTR) * 100;
    const minusDI = smoothTR === 0 ? 0 : (smoothMinusDM / smoothTR) * 100;

    const diSum = plusDI + minusDI;
    const dx = diSum === 0 ? 0 : (Math.abs(plusDI - minusDI) / diSum) * 100;
    dxValues.push(dx);
  }

  // Step 4: ADX = Wilder's smoothed DX
  if (dxValues.length < period) return [];

  let adx = dxValues.slice(0, period).reduce((s, v) => s + v, 0) / period;
  // The first ADX value corresponds to candle at index: 1 + period + (period - 1) + (period - 1) = 3*period - 1
  // Simplified: period (for initial smooth) + period (for DX collection) = 2*period from start of TR array
  // Which is candle index 2*period + 1
  const firstCandleIdx = 2 * period;
  if (firstCandleIdx < candles.length) {
    results.push({ timestamp: candles[firstCandleIdx].timestamp, value: adx });
  }

  for (let i = period; i < dxValues.length; i++) {
    adx = (adx * (period - 1) + dxValues[i]) / period;
    const candleIdx = i + period + 1;
    if (candleIdx < candles.length) {
      results.push({ timestamp: candles[candleIdx].timestamp, value: adx });
    }
  }

  return results;
}
