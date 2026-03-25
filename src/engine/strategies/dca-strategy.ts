import { BaseStrategy } from './types';
import type { StrategyContext } from './types';
import type { Signal, OrderRequest, DCAParams, StrategyType } from '@/lib/types';
import { computeSMA, latest } from '../indicators';
import { DEFAULT_DCA_PARAMS } from '@/lib/constants';

/**
 * Dollar Cost Averaging (DCA) Strategy
 *
 * Buys a fixed USD amount at regular intervals.
 * Optional: increases buy amount when price is below the moving average
 * (buying more when it's "cheap").
 */
export class DCAStrategy extends BaseStrategy {
  readonly type: StrategyType = 'dca';
  readonly name = 'DCA';

  private params!: DCAParams;
  private lastBuyTime: number = 0;

  initialize(context: StrategyContext): void {
    super.initialize(context);
    this.params = { ...DEFAULT_DCA_PARAMS, ...(context.bot.strategyConfig as Partial<DCAParams>) };
    this.minEvalIntervalMs = 30_000; // Check every 30s
  }

  evaluate(): Signal[] {
    const now = Date.now();
    if (now - this.lastBuyTime < this.params.intervalMs) return [];

    const price = this.context.getCurrentPrice(this.pair);
    if (!price) return [];

    // Determine buy multiplier based on MA
    let multiplier = 1;
    if (this.params.useMAWeighting) {
      const candles = this.context.getCandles(this.pair);
      if (candles.length >= this.params.maPeriod) {
        const smaSeries = computeSMA(candles, this.params.maPeriod);
        const sma = latest(smaSeries);
        if (sma !== null && price < sma) {
          // Price below MA: increase buy size (up to maxMultiplier)
          const discount = (sma - price) / sma;
          multiplier = Math.min(1 + discount * 5, this.params.maxMultiplier);
        }
      }
    }

    this.lastBuyTime = now;

    return [{
      pair: this.pair,
      side: 'long',
      strength: 0.5 * multiplier,
      reason: `DCA buy: $${(this.params.buyAmount * multiplier).toFixed(2)} at ${price.toFixed(2)} (${multiplier.toFixed(2)}x)`,
      indicators: { price, multiplier, buyAmountUsd: this.params.buyAmount * multiplier },
      timestamp: now,
    }];
  }

  createOrders(signals: Signal[]): OrderRequest[] {
    return signals.map((signal) => {
      const price = signal.indicators.price ?? 0;
      const buyAmountUsd = signal.indicators.buyAmountUsd ?? this.params.buyAmount;
      const size = buyAmountUsd / price;

      return {
        botId: this.bot.id,
        pair: this.pair,
        venue: this.bot.venue,
        side: 'long',
        action: 'open',
        size,
        price,
        leverage: 1, // DCA typically no leverage
        strategy: this.type,
      };
    });
  }

  // DCA doesn't actively manage positions — it accumulates
  managePositions(): OrderRequest[] {
    return [];
  }
}
