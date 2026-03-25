import { BaseStrategy } from './types';
import type { StrategyContext } from './types';
import type { Signal, OrderRequest, MeanReversionParams, StrategyType } from '@/lib/types';
import { computeRSI, computeBollingerBands, computeADX, computeATR, latest, latestBB } from '../indicators';
import { DEFAULT_MEAN_REVERSION_PARAMS } from '@/lib/constants';

/**
 * Mean Reversion Strategy
 *
 * Trades price extremes back to the mean:
 * - Long when price touches lower Bollinger Band + RSI < 30
 * - Short when price touches upper Bollinger Band + RSI > 70
 * - Exit at BB midline
 * - DISABLED when ADX > 30 (strong trend = mean reversion fails)
 */
export class MeanReversionStrategy extends BaseStrategy {
  readonly type: StrategyType = 'mean_reversion';
  readonly name = 'Mean Reversion';

  private params!: MeanReversionParams;

  initialize(context: StrategyContext): void {
    super.initialize(context);
    this.params = { ...DEFAULT_MEAN_REVERSION_PARAMS, ...(context.bot.strategyConfig as Partial<MeanReversionParams>) };
    this.minEvalIntervalMs = 10_000;
  }

  evaluate(): Signal[] {
    if (!this.shouldEvaluate()) return [];

    const candles = this.context.getCandles(this.pair);
    if (candles.length < 50) return [];

    const price = this.context.getCurrentPrice(this.pair);
    if (!price) return [];

    // Check if already in position
    const position = this.context.getPosition(this.bot.id);
    if (position) return [];

    // Compute indicators
    const rsiSeries = computeRSI(candles, this.params.rsiPeriod);
    const bbSeries = computeBollingerBands(candles, this.params.bbPeriod, this.params.bbStdDev);
    const adxSeries = computeADX(candles, this.params.adxPeriod);
    const atrSeries = computeATR(candles, 14);

    const rsi = latest(rsiSeries);
    const bb = latestBB(bbSeries);
    const adx = latest(adxSeries);
    const atr = latest(atrSeries);

    if (rsi === null || !bb || adx === null || atr === null) return [];

    // REGIME FILTER: Skip if trending market
    if (adx > this.params.adxTrendThreshold) return [];

    const signals: Signal[] = [];

    // LONG: Price at or below lower BB + RSI oversold
    if (price <= bb.lower && rsi < this.params.rsiOversold) {
      signals.push({
        pair: this.pair,
        side: 'long',
        strength: Math.min((this.params.rsiOversold - rsi) / 20, 1),
        reason: `Mean reversion long: RSI=${rsi.toFixed(1)}, price at lower BB, ADX=${adx.toFixed(1)}`,
        indicators: { rsi, adx, bbLower: bb.lower, bbMiddle: bb.middle, atr, price },
        timestamp: Date.now(),
      });
    }

    // SHORT: Price at or above upper BB + RSI overbought
    if (price >= bb.upper && rsi > this.params.rsiOverbought) {
      signals.push({
        pair: this.pair,
        side: 'short',
        strength: Math.min((rsi - this.params.rsiOverbought) / 20, 1),
        reason: `Mean reversion short: RSI=${rsi.toFixed(1)}, price at upper BB, ADX=${adx.toFixed(1)}`,
        indicators: { rsi, adx, bbUpper: bb.upper, bbMiddle: bb.middle, atr, price },
        timestamp: Date.now(),
      });
    }

    return signals;
  }

  createOrders(signals: Signal[]): OrderRequest[] {
    return signals.map((signal) => {
      const price = signal.indicators.price ?? 0;
      const atr = signal.indicators.atr ?? 0;
      const bbMiddle = signal.indicators.bbMiddle ?? price;

      // Stop loss: 2x ATR beyond entry
      const stopLoss = signal.side === 'long'
        ? price - atr * 2
        : price + atr * 2;

      // Take profit: at BB midline
      const takeProfit = bbMiddle;

      const riskUsd = this.capital * 0.015; // 1.5% risk for mean reversion
      const stopDistance = Math.abs(price - stopLoss);
      const sizeBase = stopDistance > 0 ? riskUsd / stopDistance : 0;
      const maxSize = (this.capital * this.leverage * 0.15) / price;

      return {
        botId: this.bot.id,
        pair: this.pair,
        venue: this.bot.venue,
        side: signal.side,
        action: 'open',
        size: Math.min(sizeBase, maxSize),
        price,
        leverage: this.leverage,
        stopLoss,
        takeProfit,
        strategy: this.type,
      };
    });
  }

  managePositions(): OrderRequest[] {
    const position = this.context.getPosition(this.bot.id);
    if (!position) return [];

    const price = this.context.getCurrentPrice(this.pair);
    if (!price) return [];

    const orders: OrderRequest[] = [];

    // Check stop loss
    if (position.stopLoss) {
      const hitStop = position.side === 'long'
        ? price <= position.stopLoss
        : price >= position.stopLoss;
      if (hitStop) {
        orders.push(this.closeOrder(position.size, price));
        return orders;
      }
    }

    // Check take profit (BB midline)
    if (position.takeProfit) {
      const hitTP = position.side === 'long'
        ? price >= position.takeProfit
        : price <= position.takeProfit;
      if (hitTP) {
        orders.push(this.closeOrder(position.size, price));
      }
    }

    return orders;
  }

  private closeOrder(size: number, price: number): OrderRequest {
    const position = this.context.getPosition(this.bot.id)!;
    return {
      botId: this.bot.id,
      pair: this.pair,
      venue: this.bot.venue,
      side: position.side,
      action: 'close',
      size,
      price,
      leverage: this.leverage,
      strategy: this.type,
    };
  }
}
