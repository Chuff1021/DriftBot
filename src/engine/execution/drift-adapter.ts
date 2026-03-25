import type { VenueAdapter } from './venue-interface';
import type { OrderRequest, OrderResult, Position, PriceUpdate, FundingRate } from '@/lib/types';
import { getMarketIndex } from '@/lib/constants';
import { generateId } from '@/lib/utils';

/**
 * Drift Protocol Adapter
 *
 * Connects to Drift Protocol on Solana for live perpetual futures trading.
 * Uses @drift-labs/sdk for all on-chain operations.
 *
 * NOTE: This adapter requires a funded Solana wallet with USDC deposited
 * into Drift as collateral.
 */
export class DriftAdapter implements VenueAdapter {
  readonly name = 'drift';
  readonly isLive = true;

  private driftClient: any = null;
  private user: any = null;
  private connection: any = null;
  private wallet: any = null;
  private priceCallbacks: ((update: PriceUpdate) => void)[] = [];
  private fundingCallbacks: ((rate: FundingRate) => void)[] = [];
  private priceSubscriptionId: number | null = null;

  constructor(
    private rpcUrl: string,
    private keypairBytes?: Uint8Array
  ) {}

  async connect(): Promise<void> {
    try {
      // Dynamic imports to avoid SSR issues
      // Use Drift SDK's re-exported Solana types to avoid version conflicts
      const driftSdk = await import('@drift-labs/sdk');
      const { Connection } = await import('@solana/web3.js');

      this.connection = new Connection(this.rpcUrl, 'confirmed');

      if (this.keypairBytes) {
        // Use Keypair from drift SDK's dependency to avoid type conflicts
        const { Keypair } = await import('@solana/web3.js');
        const keypair = Keypair.fromSecretKey(this.keypairBytes);
        this.wallet = new (driftSdk as any).Wallet(keypair as any);
      } else {
        throw new Error('No keypair provided for Drift adapter');
      }

      // Initialize Drift SDK
      (driftSdk as any).initialize({ env: 'mainnet-beta' });

      this.driftClient = new (driftSdk as any).DriftClient({
        connection: this.connection,
        wallet: this.wallet,
        env: 'mainnet-beta',
      });

      await this.driftClient.subscribe();
      this.user = this.driftClient.getUser();

      console.log('[DRIFT] Connected to Drift Protocol on mainnet-beta');
    } catch (error) {
      console.error('[DRIFT] Connection failed:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.driftClient) {
      await this.driftClient.unsubscribe();
      this.driftClient = null;
    }
    console.log('[DRIFT] Disconnected');
  }

  async submitOrder(order: OrderRequest): Promise<OrderResult> {
    if (!this.driftClient) {
      return { success: false, error: 'Not connected to Drift', timestamp: Date.now() };
    }

    try {
      const marketIndex = getMarketIndex(order.pair);
      const driftSdk = await import('@drift-labs/sdk');
      const { BN, PositionDirection, OrderType } = driftSdk as any;

      const baseAssetAmount = new BN(Math.floor(order.size * 1e9)); // Convert to base precision
      const direction = order.side === 'long'
        ? PositionDirection.LONG
        : PositionDirection.SHORT;

      if (order.action === 'open' || order.action === 'increase') {
        const txSig = await this.driftClient.placePerpOrder({
          marketIndex,
          direction,
          baseAssetAmount,
          orderType: OrderType.MARKET,
        });

        return {
          success: true,
          orderId: generateId(),
          fillPrice: order.price,
          fillSize: order.size,
          fee: order.size * order.price * 0.0005,
          txSignature: txSig,
          timestamp: Date.now(),
        };
      }

      if (order.action === 'close' || order.action === 'reduce') {
        const txSig = await this.driftClient.placePerpOrder({
          marketIndex,
          direction: order.side === 'long'
            ? PositionDirection.SHORT  // Close long = sell
            : PositionDirection.LONG,  // Close short = buy
          baseAssetAmount,
          orderType: OrderType.MARKET,
          reduceOnly: true,
        });

        return {
          success: true,
          orderId: generateId(),
          fillPrice: order.price,
          fillSize: order.size,
          fee: order.size * order.price * 0.0005,
          txSignature: txSig,
          timestamp: Date.now(),
        };
      }

      return { success: false, error: 'Unknown action', timestamp: Date.now() };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('[DRIFT] Order failed:', msg);
      return { success: false, error: msg, timestamp: Date.now() };
    }
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    try {
      if (!this.driftClient) return false;
      await this.driftClient.cancelOrder(orderId);
      return true;
    } catch {
      return false;
    }
  }

  async getPositions(): Promise<Position[]> {
    if (!this.user) return [];

    try {
      const perpPositions = this.user.getPerpPositions();
      return perpPositions
        .filter((p: any) => !p.baseAssetAmount.isZero())
        .map((p: any) => ({
          id: `drift-${p.marketIndex}`,
          botId: '', // Will be matched by engine
          pair: this.marketIndexToPair(p.marketIndex),
          venue: 'drift' as const,
          side: p.baseAssetAmount.toNumber() > 0 ? 'long' as const : 'short' as const,
          size: Math.abs(p.baseAssetAmount.toNumber()) / 1e9,
          entryPrice: p.entryPrice.toNumber() / 1e6,
          markPrice: 0, // Updated by price feed
          unrealizedPnl: p.unrealizedPnl?.toNumber() / 1e6 || 0,
          leverage: 1,
          openedAt: Date.now(),
          updatedAt: Date.now(),
        }));
    } catch (error) {
      console.error('[DRIFT] Failed to get positions:', error);
      return [];
    }
  }

  async getBalance(): Promise<number> {
    if (!this.user) return 0;
    try {
      const collateral = this.user.getTotalCollateral();
      return collateral.toNumber() / 1e6; // USDC has 6 decimals
    } catch {
      return 0;
    }
  }

  async getPrice(pair: string): Promise<number | null> {
    if (!this.driftClient) return null;
    try {
      const marketIndex = getMarketIndex(pair);
      const oraclePrice = this.driftClient.getOracleDataForPerpMarket(marketIndex);
      return oraclePrice.price.toNumber() / 1e6;
    } catch {
      return null;
    }
  }

  async getFundingRate(pair: string): Promise<FundingRate | null> {
    if (!this.driftClient) return null;
    try {
      const marketIndex = getMarketIndex(pair);
      const market = this.driftClient.getPerpMarketAccount(marketIndex);
      const rate = market.amm.lastFundingRate.toNumber() / 1e9;
      return {
        pair,
        rate,
        nextFundingTime: Date.now() + 3600_000, // Drift settles hourly
        timestamp: Date.now(),
      };
    } catch {
      return null;
    }
  }

  onPriceUpdate(callback: (update: PriceUpdate) => void): void {
    this.priceCallbacks.push(callback);
  }

  onFundingUpdate(callback: (rate: FundingRate) => void): void {
    this.fundingCallbacks.push(callback);
  }

  private marketIndexToPair(marketIndex: number): string {
    const map: Record<number, string> = {
      0: 'SOL-PERP', 1: 'BTC-PERP', 2: 'ETH-PERP',
      3: 'APT-PERP', 6: 'ARB-PERP', 7: 'DOGE-PERP',
    };
    return map[marketIndex] ?? `UNKNOWN-${marketIndex}`;
  }
}
