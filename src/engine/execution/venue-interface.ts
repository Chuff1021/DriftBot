import type { OrderRequest, OrderResult, Position, PriceUpdate, FundingRate } from '@/lib/types';

/**
 * Abstract venue adapter interface.
 * All exchange connections (Drift, Jupiter, Paper) implement this.
 */
export interface VenueAdapter {
  readonly name: string;
  readonly isLive: boolean;

  /** Connect to the exchange */
  connect(): Promise<void>;

  /** Disconnect */
  disconnect(): Promise<void>;

  /** Submit an order */
  submitOrder(order: OrderRequest): Promise<OrderResult>;

  /** Cancel an order by ID */
  cancelOrder(orderId: string): Promise<boolean>;

  /** Get current positions */
  getPositions(): Promise<Position[]>;

  /** Get current balance in USD (USDC) */
  getBalance(): Promise<number>;

  /** Get current price for a pair */
  getPrice(pair: string): Promise<number | null>;

  /** Get current funding rate for a pair */
  getFundingRate(pair: string): Promise<FundingRate | null>;

  /** Subscribe to price updates */
  onPriceUpdate(callback: (update: PriceUpdate) => void): void;

  /** Subscribe to funding rate updates */
  onFundingUpdate(callback: (rate: FundingRate) => void): void;
}
