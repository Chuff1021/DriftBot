import { BaseStrategy } from './types';
import type { StrategyContext } from './types';
import type { Signal, OrderRequest, MomentumParams, StrategyType } from '@/lib/types';
import { computeRSI, computeMACD, computeBollingerBands, computeATR, latest, latestMACD, prevMACD, latestBB } from '../indicators';
import { DEFAULT_MOMENTUM_PARAMS } from '@/lib/constants';
import { generateId } from '@/lib/utils';

/**
 * Momentum Strategy
 *
 * Multi-indicator trend following:
 * - RSI(14) for momentum confirmation
 * - MACD(12,26,9) for trend direction
 * - Bollinger Bands(20,2) for price context
 * - ATR(14) for dynamic stop loss / take profit
 *
 * Entry Long:  RSI > 55, MACD histogram positive & increasing, price > BB midline
 * Entry Short: RSI < 45, MACD histogram negative & decreasing, price < BB midline
 * Exit: ATR-based stop loss (1.5x) and take profit (2.5x)
 */
export class MomentumStrategy extends BaseStrategy {
  readonly type: StrategyType = 'momentum';
  readonly name = 'Momentum';

  private params!: MomentumParams;

  initialize(context: StrategyContext): void {
    super.initialize(context);
    this.params = { ...DEFAULT_MOMENTUM_PARAMS, ...(context.bot.strategyConfig as Partial<MomentumParams>) };
    this.minEvalIntervalMs = 10_000;
  }

  evaluate(): Signal[] {
    if (!this.shouldEvaluate()) return [];

    const candles = this.context.getCandles(this.pair);
    if (candles.length < 50) return [];

    const price = this.context.getCurrentPrice(this.pair);
    if (!price) return [];

    // Compute indicators
    const rsiSeries = computeRSI(candles, this.params.rsiPeriod);
    const macdSeries = computeMACD(candles, this.params.macdFast, this.params.macdSlow, this.params.macdSignal);
    const bbSeries = computeBollingerBands(candles, this.params.bbPeriod, this.params.bbStdDev);
    const atrSeries = computeATR(candles, this.params.atrPeriod);

    const rsi = latest(rsiSeries);
    const macd = latestMACD(macdSeries);
    const prevMacd = prevMACD(macdSeries);
    const bb = latestBB(bbSeries);
    const atr = latest(atrSeries);

    if (rsi === null || !macd || !prevMacd || !bb || atr === null) return [];

    const signals: Signal[] = [];

    // Check for existing position
    const position = this.context.getPosition(this.bot.id);
    if (position) return []; // Already in a trade, let managePositions handle

    // LONG signal
    const longRsi = rsi > this.params.rsiLongThreshold;
    const longMacd = macd.histogram > 0 && macd.histogram > prevMacd.histogram;
    const longBb = price > bb.middle;

    if (longRsi && longMacd && longBb) {
      signals.push({
        pair: this.pair,
        side: 'long',
        strength: Math.min((rsi - 50) / 30 + Math.abs(macd.histogram) * 10, 1),
        reason: `Momentum long: RSI=${rsi.toFixed(1)}, MACD hist=${macd.histogram.toFixed(4)}, price above BB mid`,
        indicators: { rsi, macdHist: macd.histogram, bbMiddle: bb.middle, atr, price },
        timestamp: Date.now(),
      });
    }

    // SHORT signal
    const shortRsi = rsi < this.params.rsiShortThreshold;
    const shortMacd = macd.histogram < 0 && macd.histogram < prevMacd.histogram;
    const shortBb = price < bb.middle;

    if (shortRsi && shortMacd && shortBb) {
      signals.push({
        pair: this.pair,
        side: 'short',
        strength: Math.min((50 - rsi) / 30 + Math.abs(macd.histogram) * 10, 1),
        reason: `Momentum short: RSI=${rsi.toFixed(1)}, MACD hist=${macd.histogram.toFixed(4)}, price below BB mid`,
        indicators: { rsi, macdHist: macd.histogram, bbMiddle: bb.middle, atr, price },
        timestamp: Date.now(),
      });
    }

    return signals;
  }

  createOrders(signals: Signal[]): OrderRequest[] {
    return signals.map((signal) => {
      const atr = signal.indicators.atr ?? 0;
      const price = signal.indicators.price ?? 0;
      const stopLoss = signal.side === 'long'
        ? price - atr * this.params.stopLossAtrMult
        : price + atr * this.params.stopLossAtrMult;
      const takeProfit = signal.side === 'long'
        ? price + atr * this.params.takeProfitAtrMult
        : price - atr * this.params.takeProfitAtrMult;

      // Position size: risk per trade / distance to stop
      const riskUsd = this.capital * 0.02; // 2% risk
      const stopDistance = Math.abs(price - stopLoss);
      const sizeBase = stopDistance > 0 ? riskUsd / stopDistance : 0;
      const maxSizeByCapital = (this.capital * this.leverage * 0.2) / price; // 20% of leveraged capital

      return {
        botId: this.bot.id,
        pair: this.pair,
        venue: this.bot.venue,
        side: signal.side,
        action: 'open',
        size: Math.min(sizeBase, maxSizeByCapital),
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
        orders.push({
          botId: this.bot.id,
          pair: this.pair,
          venue: this.bot.venue,
          side: position.side,
          action: 'close',
          size: position.size,
          price,
          leverage: this.leverage,
          strategy: this.type,
        });
      }
    }

    // Check take profit
    if (position.takeProfit) {
      const hitTP = position.side === 'long'
        ? price >= position.takeProfit
        : price <= position.takeProfit;

      if (hitTP) {
        orders.push({
          botId: this.bot.id,
          pair: this.pair,
          venue: this.bot.venue,
          side: position.side,
          action: 'close',
          size: position.size,
          price,
          leverage: this.leverage,
          strategy: this.type,
        });
      }
    }

    return orders;
  }
}
