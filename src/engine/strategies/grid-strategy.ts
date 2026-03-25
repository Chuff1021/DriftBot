import { BaseStrategy } from './types';
import type { StrategyContext } from './types';
import type { Signal, OrderRequest, GridParams, StrategyType } from '@/lib/types';
import { DEFAULT_GRID_PARAMS } from '@/lib/constants';

interface GridLevel {
  price: number;
  side: 'long' | 'short';
  filled: boolean;
}

/**
 * Grid Trading Strategy
 *
 * Places buy orders below current price and sell orders above it
 * at fixed intervals. Profits from price oscillation.
 *
 * Auto-initializes grid around current market price if upper/lower not set.
 */
export class GridStrategy extends BaseStrategy {
  readonly type: StrategyType = 'grid';
  readonly name = 'Grid';

  private params!: GridParams;
  private gridLevels: GridLevel[] = [];
  private lastGridReset: number = 0;
  private gridResetIntervalMs = 60 * 60 * 1000; // Reset grid every hour if price drifts far

  initialize(context: StrategyContext): void {
    super.initialize(context);
    this.params = { ...DEFAULT_GRID_PARAMS, ...(context.bot.strategyConfig as Partial<GridParams>) };
    this.minEvalIntervalMs = 5_000;
  }

  evaluate(): Signal[] {
    if (!this.shouldEvaluate()) return [];

    const price = this.context.getCurrentPrice(this.pair);
    if (!price) return [];

    // Initialize or reset grid if needed
    if (this.gridLevels.length === 0 || this.shouldResetGrid(price)) {
      this.initializeGrid(price);
    }

    const signals: Signal[] = [];

    for (const level of this.gridLevels) {
      if (level.filled) continue;

      // Buy levels: price dropped to or below level
      if (level.side === 'long' && price <= level.price) {
        signals.push({
          pair: this.pair,
          side: 'long',
          strength: 0.7,
          reason: `Grid buy at ${level.price.toFixed(2)}`,
          indicators: { gridPrice: level.price, currentPrice: price },
          timestamp: Date.now(),
        });
        level.filled = true;
      }

      // Sell levels: price rose to or above level
      if (level.side === 'short' && price >= level.price) {
        signals.push({
          pair: this.pair,
          side: 'short',
          strength: 0.7,
          reason: `Grid sell at ${level.price.toFixed(2)}`,
          indicators: { gridPrice: level.price, currentPrice: price },
          timestamp: Date.now(),
        });
        level.filled = true;
      }
    }

    return signals;
  }

  createOrders(signals: Signal[]): OrderRequest[] {
    const sizePerGrid = this.capital / this.params.gridCount;
    const price = this.context.getCurrentPrice(this.pair) ?? 0;

    return signals.map((signal) => ({
      botId: this.bot.id,
      pair: this.pair,
      venue: this.bot.venue,
      side: signal.side,
      action: 'open',
      size: sizePerGrid / price,
      price: signal.indicators.gridPrice ?? price,
      leverage: this.leverage,
      strategy: this.type,
    }));
  }

  managePositions(): OrderRequest[] {
    // Grid strategy manages through grid levels rather than individual position management
    // Close positions when opposite grid level hits (handled in evaluate)
    const positions = this.context.getPositions(this.bot.id);
    const price = this.context.getCurrentPrice(this.pair);
    if (!price || positions.length === 0) return [];

    const orders: OrderRequest[] = [];
    const spacing = this.params.gridSpacing / 100;

    for (const pos of positions) {
      // Take profit at next grid level
      const tp = pos.side === 'long'
        ? pos.entryPrice * (1 + spacing)
        : pos.entryPrice * (1 - spacing);

      const hitTP = pos.side === 'long' ? price >= tp : price <= tp;
      if (hitTP) {
        orders.push({
          botId: this.bot.id,
          pair: this.pair,
          venue: this.bot.venue,
          side: pos.side,
          action: 'close',
          size: pos.size,
          price,
          leverage: this.leverage,
          strategy: this.type,
        });

        // Reset the corresponding grid level so it can be re-triggered
        const closestLevel = this.gridLevels.find(
          (l) => l.filled && Math.abs(l.price - pos.entryPrice) < pos.entryPrice * spacing * 0.5
        );
        if (closestLevel) closestLevel.filled = false;
      }
    }

    return orders;
  }

  private initializeGrid(currentPrice: number): void {
    const spacing = this.params.gridSpacing / 100;
    const halfGrid = Math.floor(this.params.gridCount / 2);

    this.gridLevels = [];

    // Buy levels below current price
    for (let i = 1; i <= halfGrid; i++) {
      this.gridLevels.push({
        price: currentPrice * (1 - spacing * i),
        side: 'long',
        filled: false,
      });
    }

    // Sell levels above current price
    for (let i = 1; i <= halfGrid; i++) {
      this.gridLevels.push({
        price: currentPrice * (1 + spacing * i),
        side: 'short',
        filled: false,
      });
    }

    this.lastGridReset = Date.now();
  }

  private shouldResetGrid(currentPrice: number): boolean {
    if (Date.now() - this.lastGridReset < this.gridResetIntervalMs) return false;

    // Check if price has drifted too far from grid center
    if (this.gridLevels.length === 0) return true;

    const gridCenter = this.gridLevels.reduce((s, l) => s + l.price, 0) / this.gridLevels.length;
    const drift = Math.abs(currentPrice - gridCenter) / gridCenter;

    // Reset if price drifted more than 2x grid spacing
    return drift > (this.params.gridSpacing / 100) * 2;
  }
}
