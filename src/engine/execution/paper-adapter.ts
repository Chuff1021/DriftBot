import type { VenueAdapter } from './venue-interface';
import type { OrderRequest, OrderResult, Position, PriceUpdate, FundingRate } from '@/lib/types';
import { generateId } from '@/lib/utils';

/**
 * Paper Trading Adapter
 *
 * Simulates order execution with realistic slippage and fees.
 * No real money involved — perfect for strategy validation.
 */
export class PaperAdapter implements VenueAdapter {
  readonly name = 'paper';
  readonly isLive = false;

  private balance: number;
  private positions = new Map<string, Position>();
  private prices = new Map<string, number>();
  private fundingRates = new Map<string, FundingRate>();
  private priceCallbacks: ((update: PriceUpdate) => void)[] = [];
  private fundingCallbacks: ((rate: FundingRate) => void)[] = [];

  // Simulation parameters
  private readonly slippagePct = 0.001;  // 0.1% slippage
  private readonly feePct = 0.0005;       // 0.05% fee (typical Drift taker fee)

  constructor(initialBalance: number = 1000) {
    this.balance = initialBalance;
  }

  async connect(): Promise<void> {
    console.log('[PAPER] Paper trading adapter connected');
  }

  async disconnect(): Promise<void> {
    console.log('[PAPER] Paper trading adapter disconnected');
  }

  async submitOrder(order: OrderRequest): Promise<OrderResult> {
    const price = this.prices.get(order.pair);
    if (!price) {
      return {
        success: false,
        error: `No price available for ${order.pair}`,
        timestamp: Date.now(),
      };
    }

    // Apply slippage
    const slippage = price * this.slippagePct;
    const fillPrice = order.side === 'long'
      ? price + slippage  // Buy higher
      : price - slippage; // Sell lower

    const notional = order.size * fillPrice;
    const fee = notional * this.feePct;
    const requiredMargin = notional / order.leverage;

    if (order.action === 'open' || order.action === 'increase') {
      if (requiredMargin + fee > this.balance) {
        return {
          success: false,
          error: `Insufficient balance: need $${(requiredMargin + fee).toFixed(2)}, have $${this.balance.toFixed(2)}`,
          timestamp: Date.now(),
        };
      }

      this.balance -= requiredMargin + fee;

      const posId = generateId();
      const existing = this.findBotPosition(order.botId, order.pair);

      if (existing && order.action === 'increase') {
        // Average into existing position
        const totalSize = existing.size + order.size;
        existing.entryPrice = (existing.entryPrice * existing.size + fillPrice * order.size) / totalSize;
        existing.size = totalSize;
        existing.updatedAt = Date.now();
      } else {
        // New position
        this.positions.set(posId, {
          id: posId,
          botId: order.botId,
          pair: order.pair,
          venue: 'paper',
          side: order.side,
          size: order.size,
          entryPrice: fillPrice,
          markPrice: fillPrice,
          unrealizedPnl: 0,
          leverage: order.leverage,
          stopLoss: order.stopLoss,
          takeProfit: order.takeProfit,
          openedAt: Date.now(),
          updatedAt: Date.now(),
        });
      }

      return {
        success: true,
        orderId: posId,
        fillPrice,
        fillSize: order.size,
        fee,
        timestamp: Date.now(),
      };
    }

    // Close or reduce position
    if (order.action === 'close' || order.action === 'reduce') {
      const position = this.findBotPosition(order.botId, order.pair);
      if (!position) {
        return {
          success: false,
          error: 'No position to close',
          timestamp: Date.now(),
        };
      }

      const closeSize = Math.min(order.size, position.size);
      const pnl = position.side === 'long'
        ? (fillPrice - position.entryPrice) * closeSize
        : (position.entryPrice - fillPrice) * closeSize;
      const leveragedPnl = pnl * position.leverage;

      // Return margin + PnL
      const marginReturn = (closeSize * position.entryPrice) / position.leverage;
      this.balance += marginReturn + leveragedPnl - fee;

      if (closeSize >= position.size) {
        // Fully closed
        this.positions.delete(position.id);
      } else {
        // Partially closed
        position.size -= closeSize;
        position.updatedAt = Date.now();
      }

      return {
        success: true,
        orderId: position.id,
        fillPrice,
        fillSize: closeSize,
        fee,
        timestamp: Date.now(),
      };
    }

    return { success: false, error: 'Unknown action', timestamp: Date.now() };
  }

  async cancelOrder(_orderId: string): Promise<boolean> {
    return true; // Paper trading has instant fills, no pending orders
  }

  async getPositions(): Promise<Position[]> {
    // Update mark prices
    for (const pos of this.positions.values()) {
      const price = this.prices.get(pos.pair);
      if (price) {
        pos.markPrice = price;
        pos.unrealizedPnl = pos.side === 'long'
          ? (price - pos.entryPrice) * pos.size * pos.leverage
          : (pos.entryPrice - price) * pos.size * pos.leverage;
      }
    }
    return Array.from(this.positions.values());
  }

  async getBalance(): Promise<number> {
    return this.balance;
  }

  async getPrice(pair: string): Promise<number | null> {
    return this.prices.get(pair) ?? null;
  }

  async getFundingRate(pair: string): Promise<FundingRate | null> {
    return this.fundingRates.get(pair) ?? null;
  }

  onPriceUpdate(callback: (update: PriceUpdate) => void): void {
    this.priceCallbacks.push(callback);
  }

  onFundingUpdate(callback: (rate: FundingRate) => void): void {
    this.fundingCallbacks.push(callback);
  }

  // ─── Paper-specific methods ───────────────────────────────────────

  /** Feed a price into the paper adapter (called by market stream) */
  feedPrice(pair: string, price: number): void {
    this.prices.set(pair, price);
    const update: PriceUpdate = { pair, price, timestamp: Date.now() };
    this.priceCallbacks.forEach((cb) => cb(update));
  }

  /** Feed a funding rate */
  feedFundingRate(pair: string, rate: number): void {
    const fr: FundingRate = {
      pair,
      rate,
      nextFundingTime: Date.now() + 8 * 60 * 60 * 1000,
      timestamp: Date.now(),
    };
    this.fundingRates.set(pair, fr);
    this.fundingCallbacks.forEach((cb) => cb(fr));
  }

  /** Set balance directly (for testing) */
  setBalance(balance: number): void {
    this.balance = balance;
  }

  private findBotPosition(botId: string, pair: string): Position | undefined {
    for (const pos of this.positions.values()) {
      if (pos.botId === botId && pos.pair === pair) return pos;
    }
    return undefined;
  }
}
