import type { OrderRequest, OrderResult, Position } from '@/lib/types';
import type { VenueAdapter } from './venue-interface';
import { RiskEngine } from '../risk/risk-engine';

/**
 * Order Router
 *
 * Pipeline: Order → Risk Check → Venue Adapter → Result
 * All orders must pass risk validation before reaching the exchange.
 */
export class OrderRouter {
  constructor(
    private readonly riskEngine: RiskEngine,
    private readonly venue: VenueAdapter
  ) {}

  async route(
    order: OrderRequest,
    balance: number,
    openPositions: Position[]
  ): Promise<OrderResult> {
    // Step 1: Risk check
    const riskCheck = this.riskEngine.check(order, balance, openPositions);
    if (!riskCheck.ok) {
      console.log(`[ROUTER] Order blocked by risk engine: ${riskCheck.reason}`);
      return {
        success: false,
        error: `Risk: ${riskCheck.reason}`,
        timestamp: Date.now(),
      };
    }

    // Step 2: Submit to venue
    try {
      const result = await this.venue.submitOrder(order);

      // Step 3: Record trade P&L for daily tracking
      if (result.success && (order.action === 'close' || order.action === 'reduce')) {
        // Find the position being closed to calculate realized P&L
        const position = openPositions.find(
          (p) => p.botId === order.botId && p.pair === order.pair
        );
        if (position && result.fillPrice) {
          const pnl = position.side === 'long'
            ? (result.fillPrice - position.entryPrice) * (result.fillSize ?? order.size) * position.leverage
            : (position.entryPrice - result.fillPrice) * (result.fillSize ?? order.size) * position.leverage;
          this.riskEngine.recordTrade(pnl - (result.fee ?? 0));
        }
      }

      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error(`[ROUTER] Order execution failed: ${msg}`);
      return {
        success: false,
        error: msg,
        timestamp: Date.now(),
      };
    }
  }
}
