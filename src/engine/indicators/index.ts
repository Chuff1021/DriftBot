export { computeEMA, computeSMA, emaFromValues } from './ema';
export { computeRSI } from './rsi';
export { computeATR } from './atr';
export { computeMACD } from './macd';
export { computeBollingerBands } from './bollinger';
export { computeADX } from './adx';

import type { IndicatorPoint, MACDPoint, BollingerPoint } from '@/lib/types';

/** Get the last value from an indicator series, or null if empty */
export function latest(series: IndicatorPoint[]): number | null {
  return series.length > 0 ? series[series.length - 1].value : null;
}

/** Get the last MACD point, or null if empty */
export function latestMACD(series: MACDPoint[]): MACDPoint | null {
  return series.length > 0 ? series[series.length - 1] : null;
}

/** Get the last Bollinger point, or null if empty */
export function latestBB(series: BollingerPoint[]): BollingerPoint | null {
  return series.length > 0 ? series[series.length - 1] : null;
}

/** Get the second-to-last MACD point for trend comparison */
export function prevMACD(series: MACDPoint[]): MACDPoint | null {
  return series.length > 1 ? series[series.length - 2] : null;
}
