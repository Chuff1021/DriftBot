// ─── Core Trading Types ─────────────────────────────────────────────────────

export type Side = 'long' | 'short';
export type TradeAction = 'open' | 'close' | 'increase' | 'reduce';
export type BotStatus = 'running' | 'stopped' | 'paused' | 'error';
export type StrategyType = 'grid' | 'momentum' | 'mean_reversion' | 'dca' | 'funding_arb';
export type Venue = 'drift' | 'jupiter' | 'paper';
export type EngineStatus = 'running' | 'stopped' | 'starting' | 'error';

// ─── Market Data ────────────────────────────────────────────────────────────

export interface Candle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PriceUpdate {
  pair: string;
  price: number;
  timestamp: number;
  bid?: number;
  ask?: number;
  volume24h?: number;
}

export interface FundingRate {
  pair: string;
  rate: number;
  nextFundingTime: number;
  timestamp: number;
}

export interface MarketData {
  pair: string;
  price: number;
  candles: Candle[];
  fundingRate?: FundingRate;
  timestamp: number;
}

// ─── Indicator Values ───────────────────────────────────────────────────────

export interface IndicatorPoint {
  timestamp: number;
  value: number;
}

export interface MACDPoint {
  timestamp: number;
  macd: number;
  signal: number;
  histogram: number;
}

export interface BollingerPoint {
  timestamp: number;
  upper: number;
  middle: number;
  lower: number;
}

// ─── Signals & Orders ───────────────────────────────────────────────────────

export interface Signal {
  pair: string;
  side: Side;
  strength: number;     // 0-1 confidence
  reason: string;
  indicators: Record<string, number>;
  timestamp: number;
}

export interface OrderRequest {
  botId: string;
  pair: string;
  venue: Venue;
  side: Side;
  action: TradeAction;
  size: number;          // in base asset units
  price: number;         // limit price or market reference
  leverage: number;
  stopLoss?: number;
  takeProfit?: number;
  strategy: StrategyType;
}

export interface OrderResult {
  success: boolean;
  orderId?: string;
  fillPrice?: number;
  fillSize?: number;
  fee?: number;
  txSignature?: string;
  error?: string;
  timestamp: number;
}

// ─── Positions ──────────────────────────────────────────────────────────────

export interface Position {
  id: string;
  botId: string;
  pair: string;
  venue: Venue;
  side: Side;
  size: number;
  entryPrice: number;
  markPrice: number;
  unrealizedPnl: number;
  leverage: number;
  stopLoss?: number;
  takeProfit?: number;
  openedAt: number;
  updatedAt: number;
}

// ─── Trades ─────────────────────────────────────────────────────────────────

export interface Trade {
  id: string;
  botId: string;
  pair: string;
  venue: Venue;
  side: Side;
  action: TradeAction;
  size: number;
  price: number;
  notionalUsd: number;
  feeUsd: number;
  realizedPnl: number;
  cumulativePnl: number;
  balanceAfter: number;
  txSignature?: string;
  strategy: StrategyType;
  timestamp: number;
}

// ─── Bots ───────────────────────────────────────────────────────────────────

export interface BotConfig {
  id: string;
  name: string;
  strategy: StrategyType;
  pair: string;
  venue: Venue;
  status: BotStatus;
  capital: number;
  leverage: number;
  strategyConfig: StrategyParams;
  createdAt: number;
  updatedAt: number;
  startedAt?: number;
  stoppedAt?: number;
}

// ─── Strategy-Specific Config ───────────────────────────────────────────────

export interface GridParams {
  gridCount: number;       // 5-20
  gridSpacing: number;     // % spacing between grids
  upperPrice: number;
  lowerPrice: number;
}

export interface MomentumParams {
  rsiPeriod: number;       // default 14
  rsiLongThreshold: number;  // default 55
  rsiShortThreshold: number; // default 45
  macdFast: number;        // default 12
  macdSlow: number;        // default 26
  macdSignal: number;      // default 9
  bbPeriod: number;        // default 20
  bbStdDev: number;        // default 2
  atrPeriod: number;       // default 14
  stopLossAtrMult: number; // default 1.5
  takeProfitAtrMult: number; // default 2.5
  timeframe: string;       // '5m' | '15m' | '1h' | '4h'
}

export interface MeanReversionParams {
  bbPeriod: number;        // default 20
  bbStdDev: number;        // default 2
  rsiPeriod: number;       // default 14
  rsiOversold: number;     // default 30
  rsiOverbought: number;   // default 70
  adxPeriod: number;       // default 14
  adxTrendThreshold: number; // default 30
  timeframe: string;
}

export interface DCAParams {
  buyAmount: number;       // USD per buy
  intervalMs: number;      // buy interval in ms
  useMAWeighting: boolean; // increase size below MA
  maPeriod: number;        // default 50
  maxMultiplier: number;   // default 2x when below MA
}

export interface FundingArbParams {
  minRateThreshold: number;  // minimum abs funding rate to trade
  positionSize: number;      // USD per position
  maxHoldingPeriodMs: number; // max time to hold position
  rebalanceIntervalMs: number;
}

export type StrategyParams =
  | GridParams
  | MomentumParams
  | MeanReversionParams
  | DCAParams
  | FundingArbParams;

// ─── Risk ───────────────────────────────────────────────────────────────────

export interface RiskLimits {
  maxPositionSizeUsd: number;     // default 200 (20% of $1000)
  maxRiskPerTrade: number;        // default 0.02 (2%)
  maxConcurrentPositions: number; // default 5
  maxDailyLossUsd: number;        // default 30 (3% of $1000)
  maxDrawdownPct: number;         // default 0.10 (10%)
  maxOrdersPerMinute: number;     // default 10
  maxLeverage: number;            // default 5
}

export interface RiskCheckResult {
  ok: boolean;
  reason?: string;
}

// ─── Metrics ────────────────────────────────────────────────────────────────

export interface MetricsSnapshot {
  id?: number;
  botId: string | null;
  equityUsd: number;
  realizedPnl: number;
  unrealizedPnl: number;
  drawdownPct: number;
  winCount: number;
  lossCount: number;
  totalTrades: number;
  sharpeRatio: number | null;
  timestamp: number;
}

export interface PerformanceStats {
  totalPnl: number;
  winRate: number;
  sharpeRatio: number;
  maxDrawdown: number;
  totalTrades: number;
  avgTradeSize: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
}

// ─── Backtest ───────────────────────────────────────────────────────────────

export interface BacktestConfig {
  strategy: StrategyType;
  pair: string;
  startDate: number;
  endDate: number;
  initialCapital: number;
  leverage: number;
  strategyConfig: StrategyParams;
}

export interface BacktestResult {
  id: string;
  strategy: StrategyType;
  pair: string;
  startDate: number;
  endDate: number;
  config: StrategyParams;
  totalReturn: number;
  sharpeRatio: number | null;
  maxDrawdown: number;
  winRate: number;
  totalTrades: number;
  equityCurve: { timestamp: number; equity: number }[];
  trades: Trade[];
  createdAt: number;
}

// ─── App Config ─────────────────────────────────────────────────────────────

export interface AppConfig {
  rpcUrl: string;
  mode: 'paper' | 'live';
  tickIntervalMs: number;
  risk: RiskLimits;
  defaultPairs: string[];
  logLevel: string;
}

// ─── SSE Events ─────────────────────────────────────────────────────────────

export type SSEEventType =
  | 'price_update'
  | 'trade_executed'
  | 'bot_status_change'
  | 'equity_snapshot'
  | 'engine_status'
  | 'error';

export interface SSEEvent {
  type: SSEEventType;
  data: unknown;
  timestamp: number;
}
