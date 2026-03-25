import type {
  BotConfig,
  Candle,
  MarketData,
  OrderRequest,
  Position,
  Signal,
  StrategyType,
} from '@/lib/types';

export interface StrategyContext {
  bot: BotConfig;
  getCandles: (pair: string) => Candle[];
  getPosition: (botId: string) => Position | null;
  getPositions: (botId: string) => Position[];
  getBalance: (botId: string) => number;
  getCurrentPrice: (pair: string) => number | null;
  getFundingRate: (pair: string) => number | null;
}

export interface StrategyInterface {
  readonly type: StrategyType;
  readonly name: string;

  initialize(context: StrategyContext): void;
  onMarketUpdate(data: MarketData): void;
  evaluate(): Signal[];
  createOrders(signals: Signal[]): OrderRequest[];
  managePositions(): OrderRequest[];
  shutdown(): void;
}

export abstract class BaseStrategy implements StrategyInterface {
  abstract readonly type: StrategyType;
  abstract readonly name: string;

  protected context!: StrategyContext;
  protected lastEvaluation: number = 0;
  protected minEvalIntervalMs: number = 5_000;

  initialize(context: StrategyContext): void {
    this.context = context;
  }

  onMarketUpdate(_data: MarketData): void {
    // Override in subclasses if needed
  }

  abstract evaluate(): Signal[];

  abstract createOrders(signals: Signal[]): OrderRequest[];

  managePositions(): OrderRequest[] {
    return [];
  }

  shutdown(): void {
    // Override for cleanup
  }

  protected shouldEvaluate(): boolean {
    const now = Date.now();
    if (now - this.lastEvaluation < this.minEvalIntervalMs) return false;
    this.lastEvaluation = now;
    return true;
  }

  protected get bot() {
    return this.context.bot;
  }

  protected get pair() {
    return this.context.bot.pair;
  }

  protected get leverage() {
    return this.context.bot.leverage;
  }

  protected get capital() {
    return this.context.bot.capital;
  }
}
