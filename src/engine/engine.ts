import type { BotConfig, Candle, EngineStatus, MarketData, Position, Trade } from '@/lib/types';
import type { VenueAdapter } from './execution/venue-interface';
import type { StrategyInterface, StrategyContext } from './strategies/types';
import { createStrategy } from './strategies/registry';
import { OrderRouter } from './execution/order-router';
import { RiskEngine } from './risk/risk-engine';
import { KillSwitch } from './risk/kill-switch';
import { DrawdownMonitor } from './risk/drawdown-monitor';
import { BotStore } from './storage/bot-store';
import { TradeStore } from './storage/trade-store';
import { MetricsStore } from './storage/metrics-store';
import { DEFAULT_RISK_LIMITS, METRICS_SNAPSHOT_INTERVAL_MS } from '@/lib/constants';
import { generateId } from '@/lib/utils';

interface BotRunner {
  bot: BotConfig;
  strategy: StrategyInterface;
}

/**
 * Main Trading Engine
 *
 * Orchestrates strategy execution, risk management, and order routing.
 * Runs on a configurable tick interval (default 5s).
 */
export class Engine {
  private status: EngineStatus = 'stopped';
  private runners = new Map<string, BotRunner>();
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private metricsInterval: ReturnType<typeof setInterval> | null = null;

  // Market data cache
  private candles = new Map<string, Candle[]>();
  private currentPrices = new Map<string, number>();
  private fundingRates = new Map<string, number>();

  // Cached positions (refreshed every tick)
  private cachedPositions: Position[] = [];
  private cachedBalance: number = 0;

  // Stores
  readonly botStore = new BotStore();
  readonly tradeStore = new TradeStore();
  readonly metricsStore = new MetricsStore();

  // Risk
  readonly killSwitch = new KillSwitch();
  private riskEngine: RiskEngine;
  private drawdownMonitor: DrawdownMonitor;
  private orderRouter: OrderRouter;

  // SSE event queue
  private eventListeners: ((event: { type: string; data: any }) => void)[] = [];

  constructor(
    private readonly venue: VenueAdapter,
    private readonly tickIntervalMs: number = 5_000,
    private readonly initialBalance: number = 1000
  ) {
    this.riskEngine = new RiskEngine(this.killSwitch, DEFAULT_RISK_LIMITS);
    this.drawdownMonitor = new DrawdownMonitor(
      initialBalance,
      DEFAULT_RISK_LIMITS.maxDrawdownPct,
      DEFAULT_RISK_LIMITS.maxDailyLossUsd,
      this.killSwitch
    );
    this.orderRouter = new OrderRouter(this.riskEngine, venue);
  }

  async start(): Promise<void> {
    if (this.status === 'running') return;
    this.status = 'starting';

    try {
      await this.venue.connect();

      // Subscribe to price updates
      this.venue.onPriceUpdate((update) => {
        this.currentPrices.set(update.pair, update.price);
        this.appendCandle(update.pair, update.price, update.timestamp);
        this.emitEvent('price_update', update);
      });

      this.venue.onFundingUpdate((rate) => {
        this.fundingRates.set(rate.pair, rate.rate);
      });

      // Load and start all running bots from DB
      const runningBots = this.botStore.getByStatus('running');
      for (const bot of runningBots) {
        this.startBot(bot);
      }

      // Start tick loop
      this.tickInterval = setInterval(() => this.tick(), this.tickIntervalMs);

      // Start metrics snapshots
      this.metricsInterval = setInterval(() => this.recordMetrics(), METRICS_SNAPSHOT_INTERVAL_MS);

      this.status = 'running';
      this.emitEvent('engine_status', { status: 'running' });
      console.log(`[ENGINE] Started with ${this.runners.size} bot(s), tick=${this.tickIntervalMs}ms`);
    } catch (error) {
      this.status = 'error';
      console.error('[ENGINE] Failed to start:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (this.tickInterval) clearInterval(this.tickInterval);
    if (this.metricsInterval) clearInterval(this.metricsInterval);
    this.tickInterval = null;
    this.metricsInterval = null;

    for (const runner of this.runners.values()) {
      runner.strategy.shutdown();
    }
    this.runners.clear();

    await this.venue.disconnect();
    this.status = 'stopped';
    this.emitEvent('engine_status', { status: 'stopped' });
    console.log('[ENGINE] Stopped');
  }

  getStatus(): EngineStatus {
    return this.status;
  }

  // ─── Bot Management ─────────────────────────────────────────────

  createBot(config: Omit<BotConfig, 'id' | 'createdAt' | 'updatedAt' | 'status'>): BotConfig {
    const bot: BotConfig = {
      ...config,
      id: generateId(),
      status: 'stopped',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    this.botStore.create(bot);
    return bot;
  }

  async startBotById(id: string): Promise<void> {
    const bot = this.botStore.getById(id);
    if (!bot) throw new Error(`Bot ${id} not found`);
    this.botStore.updateStatus(id, 'running');
    bot.status = 'running';
    this.startBot(bot);
    this.emitEvent('bot_status_change', { botId: id, status: 'running' });
  }

  async stopBotById(id: string): Promise<void> {
    const runner = this.runners.get(id);
    if (runner) {
      runner.strategy.shutdown();
      this.runners.delete(id);
    }
    this.botStore.updateStatus(id, 'stopped');
    this.emitEvent('bot_status_change', { botId: id, status: 'stopped' });
  }

  deleteBotById(id: string): void {
    this.stopBotById(id);
    this.botStore.delete(id);
  }

  // ─── Data Access ────────────────────────────────────────────────

  getCurrentPrice(pair: string): number | null {
    return this.currentPrices.get(pair) ?? null;
  }

  getCandles(pair: string): Candle[] {
    return this.candles.get(pair) ?? [];
  }

  async getBalance(): Promise<number> {
    return this.venue.getBalance();
  }

  async getPositions(): Promise<Position[]> {
    return this.venue.getPositions();
  }

  // ─── SSE Events ─────────────────────────────────────────────────

  onEvent(listener: (event: { type: string; data: any }) => void): void {
    this.eventListeners.push(listener);
  }

  removeEventListener(listener: (event: { type: string; data: any }) => void): void {
    this.eventListeners = this.eventListeners.filter((l) => l !== listener);
  }

  // ─── Private ────────────────────────────────────────────────────

  private startBot(bot: BotConfig): void {
    if (this.runners.has(bot.id)) return;

    const strategy = createStrategy(bot.strategy);
    const context = this.createContext(bot);
    strategy.initialize(context);

    this.runners.set(bot.id, { bot, strategy });
    console.log(`[ENGINE] Bot started: ${bot.name} (${bot.strategy}) on ${bot.pair}`);
  }

  private createContext(bot: BotConfig): StrategyContext {
    return {
      bot,
      getCandles: (pair) => this.candles.get(pair) ?? [],
      getPosition: (botId) => {
        return this.cachedPositions.find((p) => p.botId === botId) ?? null;
      },
      getPositions: (botId) => {
        return this.cachedPositions.filter((p) => p.botId === botId);
      },
      getBalance: (_botId) => this.cachedBalance,
      getCurrentPrice: (pair) => this.currentPrices.get(pair) ?? null,
      getFundingRate: (pair) => this.fundingRates.get(pair) ?? null,
    };
  }

  private async tick(): Promise<void> {
    if (this.status !== 'running') return;

    // Refresh cached positions and balance at start of tick
    this.cachedPositions = await this.venue.getPositions();
    this.cachedBalance = await this.venue.getBalance();

    for (const [botId, runner] of this.runners) {
      try {
        // 1. Evaluate strategy signals
        const signals = runner.strategy.evaluate();

        // 2. Create orders from signals
        if (signals.length > 0) {
          const orders = runner.strategy.createOrders(signals);

          for (const order of orders) {
            const result = await this.orderRouter.route(order, this.cachedBalance, this.cachedPositions);
            if (result.success) {
              this.recordTrade(order, result, runner.bot);
              // Refresh after trade
              this.cachedPositions = await this.venue.getPositions();
              this.cachedBalance = await this.venue.getBalance();
            }
          }
        }

        // 3. Manage existing positions (stop loss, take profit)
        const exitOrders = runner.strategy.managePositions();
        for (const order of exitOrders) {
          const result = await this.orderRouter.route(order, this.cachedBalance, this.cachedPositions);
          if (result.success) {
            this.recordTrade(order, result, runner.bot);
            this.cachedPositions = await this.venue.getPositions();
            this.cachedBalance = await this.venue.getBalance();
          }
        }
      } catch (error) {
        console.error(`[ENGINE] Error in bot ${botId}:`, error);
      }
    }

    // Update drawdown monitor
    const unrealizedPnl = this.cachedPositions.reduce((s, p) => s + p.unrealizedPnl, 0);
    this.drawdownMonitor.update(this.cachedBalance + unrealizedPnl);
  }

  private recordTrade(order: any, result: any, bot: BotConfig): void {
    const trade: Trade = {
      id: generateId(),
      botId: bot.id,
      pair: order.pair,
      venue: order.venue,
      side: order.side,
      action: order.action,
      size: result.fillSize ?? order.size,
      price: result.fillPrice ?? order.price,
      notionalUsd: (result.fillSize ?? order.size) * (result.fillPrice ?? order.price),
      feeUsd: result.fee ?? 0,
      realizedPnl: 0, // Calculated on close
      cumulativePnl: this.tradeStore.getTotalPnlByBot(bot.id),
      balanceAfter: 0, // Updated after
      txSignature: result.txSignature,
      strategy: bot.strategy,
      timestamp: Date.now(),
    };

    this.tradeStore.record(trade);
    this.emitEvent('trade_executed', trade);
  }

  private async recordMetrics(): Promise<void> {
    try {
      const balance = await this.venue.getBalance();
      const positions = await this.venue.getPositions();
      const unrealizedPnl = positions.reduce((s, p) => s + p.unrealizedPnl, 0);
      const equity = balance + unrealizedPnl;

      const totalTrades = this.tradeStore.getTradeCount();

      this.metricsStore.record({
        botId: null, // Global snapshot
        equityUsd: equity,
        realizedPnl: this.riskEngine.getDailyPnl(),
        unrealizedPnl,
        drawdownPct: this.drawdownMonitor.getDrawdownPct(),
        winCount: 0,
        lossCount: 0,
        totalTrades,
        sharpeRatio: null,
        timestamp: Date.now(),
      });

      this.emitEvent('equity_snapshot', { equity, drawdownPct: this.drawdownMonitor.getDrawdownPct() });
    } catch (error) {
      console.error('[ENGINE] Metrics recording failed:', error);
    }
  }

  private appendCandle(pair: string, price: number, timestamp: number): void {
    if (!this.candles.has(pair)) {
      this.candles.set(pair, []);
    }

    const candles = this.candles.get(pair)!;
    const interval = 60_000; // 1-minute candles
    const candleTime = Math.floor(timestamp / interval) * interval;

    const last = candles[candles.length - 1];
    if (last && last.timestamp === candleTime) {
      last.high = Math.max(last.high, price);
      last.low = Math.min(last.low, price);
      last.close = price;
      last.volume += 1;
    } else {
      candles.push({
        timestamp: candleTime,
        open: price,
        high: price,
        low: price,
        close: price,
        volume: 1,
      });

      // Keep max 500 candles per pair
      if (candles.length > 500) {
        candles.splice(0, candles.length - 500);
      }
    }
  }

  private emitEvent(type: string, data: any): void {
    const event = { type, data };
    this.eventListeners.forEach((listener) => {
      try {
        listener(event);
      } catch (e) {
        console.error('[ENGINE] Event listener error:', e);
      }
    });
  }
}
