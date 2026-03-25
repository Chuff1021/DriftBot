import type { RiskLimits, MomentumParams, GridParams, MeanReversionParams, DCAParams, FundingArbParams } from './types';

// ─── Trading Pairs ──────────────────────────────────────────────────────────

export const TRADING_PAIRS = [
  { symbol: 'SOL-PERP', marketIndex: 0, label: 'SOL/USD Perpetual' },
  { symbol: 'BTC-PERP', marketIndex: 1, label: 'BTC/USD Perpetual' },
  { symbol: 'ETH-PERP', marketIndex: 2, label: 'ETH/USD Perpetual' },
  { symbol: 'APT-PERP', marketIndex: 3, label: 'APT/USD Perpetual' },
  { symbol: 'ARB-PERP', marketIndex: 6, label: 'ARB/USD Perpetual' },
  { symbol: 'DOGE-PERP', marketIndex: 7, label: 'DOGE/USD Perpetual' },
  { symbol: 'MATIC-PERP', marketIndex: 8, label: 'MATIC/USD Perpetual' },
  { symbol: 'SUI-PERP', marketIndex: 10, label: 'SUI/USD Perpetual' },
  { symbol: 'AVAX-PERP', marketIndex: 11, label: 'AVAX/USD Perpetual' },
  { symbol: 'LINK-PERP', marketIndex: 14, label: 'LINK/USD Perpetual' },
] as const;

export const DEFAULT_PAIRS = ['SOL-PERP', 'BTC-PERP', 'ETH-PERP'];

export function getMarketIndex(pair: string): number {
  const found = TRADING_PAIRS.find((p) => p.symbol === pair);
  return found?.marketIndex ?? 0;
}

// ─── Risk Defaults ──────────────────────────────────────────────────────────

export const DEFAULT_RISK_LIMITS: RiskLimits = {
  maxPositionSizeUsd: 200,
  maxRiskPerTrade: 0.02,
  maxConcurrentPositions: 5,
  maxDailyLossUsd: 30,
  maxDrawdownPct: 0.10,
  maxOrdersPerMinute: 10,
  maxLeverage: 5,
};

// ─── Strategy Defaults ──────────────────────────────────────────────────────

export const DEFAULT_MOMENTUM_PARAMS: MomentumParams = {
  rsiPeriod: 14,
  rsiLongThreshold: 55,
  rsiShortThreshold: 45,
  macdFast: 12,
  macdSlow: 26,
  macdSignal: 9,
  bbPeriod: 20,
  bbStdDev: 2,
  atrPeriod: 14,
  stopLossAtrMult: 1.5,
  takeProfitAtrMult: 2.5,
  timeframe: '15m',
};

export const DEFAULT_GRID_PARAMS: GridParams = {
  gridCount: 10,
  gridSpacing: 1.5,
  upperPrice: 0,
  lowerPrice: 0,
};

export const DEFAULT_MEAN_REVERSION_PARAMS: MeanReversionParams = {
  bbPeriod: 20,
  bbStdDev: 2,
  rsiPeriod: 14,
  rsiOversold: 30,
  rsiOverbought: 70,
  adxPeriod: 14,
  adxTrendThreshold: 30,
  timeframe: '15m',
};

export const DEFAULT_DCA_PARAMS: DCAParams = {
  buyAmount: 20,
  intervalMs: 4 * 60 * 60 * 1000, // 4 hours
  useMAWeighting: true,
  maPeriod: 50,
  maxMultiplier: 2,
};

export const DEFAULT_FUNDING_ARB_PARAMS: FundingArbParams = {
  minRateThreshold: 0.001,
  positionSize: 20,
  maxHoldingPeriodMs: 8 * 60 * 60 * 1000, // 8 hours
  rebalanceIntervalMs: 60 * 60 * 1000, // 1 hour
};

// ─── Strategy Metadata ──────────────────────────────────────────────────────

export const STRATEGY_META = {
  momentum: {
    name: 'Momentum',
    description: 'Multi-indicator trend following using RSI + MACD + Bollinger Bands. Best for trending markets.',
    riskLevel: 'Medium',
    expectedWinRate: '73-77%',
    icon: 'TrendingUp',
  },
  grid: {
    name: 'Grid',
    description: 'Places buy/sell orders at fixed price intervals. Profits from price oscillation in sideways markets.',
    riskLevel: 'Low-Medium',
    expectedWinRate: '60-70%',
    icon: 'Grid3x3',
  },
  mean_reversion: {
    name: 'Mean Reversion',
    description: 'Trades extremes back to the mean using Bollinger Bands + RSI. Disabled during strong trends.',
    riskLevel: 'Medium',
    expectedWinRate: '60-80%',
    icon: 'ArrowLeftRight',
  },
  dca: {
    name: 'DCA',
    description: 'Dollar Cost Averaging — buys fixed amounts at regular intervals. Lowest maintenance strategy.',
    riskLevel: 'Low',
    expectedWinRate: 'N/A (accumulation)',
    icon: 'Clock',
  },
  funding_arb: {
    name: 'Funding Rate Arb',
    description: 'Profits from funding rate payments on perpetual futures. Market-neutral, lowest risk.',
    riskLevel: 'Low',
    expectedWinRate: '80%+',
    icon: 'Percent',
  },
} as const;

// ─── App Defaults ───────────────────────────────────────────────────────────

export const DEFAULT_RPC_URL = 'https://api.mainnet-beta.solana.com';
export const DEFAULT_TICK_INTERVAL_MS = 5_000;
export const METRICS_SNAPSHOT_INTERVAL_MS = 30_000;
export const SSE_PRICE_THROTTLE_MS = 1_000;

// ─── UI ─────────────────────────────────────────────────────────────────────

export const COLORS = {
  bg: '#0B0E11',
  bgCard: '#1A1D23',
  bgHover: '#252830',
  profit: '#00C076',
  loss: '#F6465D',
  primary: '#2962FF',
  primaryHover: '#1E50D8',
  textPrimary: '#EAECEF',
  textSecondary: '#848E9C',
  border: '#2B2F36',
  warning: '#F0B90B',
} as const;
