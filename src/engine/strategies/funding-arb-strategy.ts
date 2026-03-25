import { BaseStrategy } from './types';
import type { StrategyContext } from './types';
import type { Signal, OrderRequest, FundingArbParams, StrategyType } from '@/lib/types';
import { DEFAULT_FUNDING_ARB_PARAMS } from '@/lib/constants';

/**
 * Funding Rate Arbitrage Strategy
 *
 * Profits from funding rate payments on perpetual futures:
 * - When funding rate is significantly positive: shorts pay longs → go SHORT to collect
 * - When funding rate is significantly negative: longs pay shorts → go LONG to collect
 *
 * Market-neutral approach — profits come from funding payments, not price direction.
 * Lowest risk strategy in the suite.
 */
export class FundingArbStrategy extends BaseStrategy {
  readonly type: StrategyType = 'funding_arb';
  readonly name = 'Funding Rate Arb';

  private params!: FundingArbParams;
  private positionOpenTime: number = 0;

  initialize(context: StrategyContext): void {
    super.initialize(context);
    this.params = { ...DEFAULT_FUNDING_ARB_PARAMS, ...(context.bot.strategyConfig as Partial<FundingArbParams>) };
    this.minEvalIntervalMs = 60_000; // Check every minute
  }

  evaluate(): Signal[] {
    if (!this.shouldEvaluate()) return [];

    const price = this.context.getCurrentPrice(this.pair);
    const fundingRate = this.context.getFundingRate(this.pair);
    if (price === null || fundingRate === null) return [];

    // Check if already in position
    const position = this.context.getPosition(this.bot.id);
    if (position) return [];

    const signals: Signal[] = [];
    const absRate = Math.abs(fundingRate);

    // Only trade when funding rate exceeds threshold
    if (absRate < this.params.minRateThreshold) return [];

    if (fundingRate > this.params.minRateThreshold) {
      // Positive funding: longs pay shorts → go SHORT to receive funding
      signals.push({
        pair: this.pair,
        side: 'short',
        strength: Math.min(absRate / 0.01, 1), // Scale strength by rate magnitude
        reason: `Funding arb: rate=${(fundingRate * 100).toFixed(4)}% → SHORT to collect`,
        indicators: { fundingRate, price, expectedHourlyReturn: fundingRate / 8 },
        timestamp: Date.now(),
      });
    } else if (fundingRate < -this.params.minRateThreshold) {
      // Negative funding: shorts pay longs → go LONG to receive funding
      signals.push({
        pair: this.pair,
        side: 'long',
        strength: Math.min(absRate / 0.01, 1),
        reason: `Funding arb: rate=${(fundingRate * 100).toFixed(4)}% → LONG to collect`,
        indicators: { fundingRate, price, expectedHourlyReturn: Math.abs(fundingRate) / 8 },
        timestamp: Date.now(),
      });
    }

    return signals;
  }

  createOrders(signals: Signal[]): OrderRequest[] {
    return signals.map((signal) => {
      const price = signal.indicators.price ?? 0;
      const size = this.params.positionSize / price;

      this.positionOpenTime = Date.now();

      return {
        botId: this.bot.id,
        pair: this.pair,
        venue: this.bot.venue,
        side: signal.side,
        action: 'open',
        size,
        price,
        leverage: this.leverage,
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
    const holdingTime = Date.now() - this.positionOpenTime;

    // Close if holding period exceeded
    if (holdingTime >= this.params.maxHoldingPeriodMs) {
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
      return orders;
    }

    // Close if funding rate flipped against us
    const fundingRate = this.context.getFundingRate(this.pair);
    if (fundingRate !== null) {
      const rateAgainstUs = (position.side === 'short' && fundingRate < -this.params.minRateThreshold) ||
                            (position.side === 'long' && fundingRate > this.params.minRateThreshold);
      if (rateAgainstUs) {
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

    // Emergency stop loss: 3% adverse move
    const pnlPct = position.side === 'long'
      ? (price - position.entryPrice) / position.entryPrice
      : (position.entryPrice - price) / position.entryPrice;

    if (pnlPct < -0.03) {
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

    return orders;
  }
}
