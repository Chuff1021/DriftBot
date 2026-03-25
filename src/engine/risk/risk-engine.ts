import type { OrderRequest, RiskCheckResult, RiskLimits, Position } from '@/lib/types';
import { KillSwitch } from './kill-switch';
import { DEFAULT_RISK_LIMITS } from '@/lib/constants';

/**
 * Risk Engine — Pre-trade validation
 *
 * Every order passes through these checks before execution:
 * 1. Kill switch check
 * 2. Balance sufficiency
 * 3. Position size limits
 * 4. Concurrent position limits
 * 5. Leverage limits
 * 6. Daily loss limit
 * 7. Rate limiting
 */
export class RiskEngine {
  private readonly killSwitch: KillSwitch;
  private readonly limits: RiskLimits;

  /** Rolling order timestamps per bot for rate limiting */
  private orderTimestamps = new Map<string, number[]>();

  /** Realized P&L tracking for daily loss */
  private dailyRealizedPnl: number = 0;
  private dailyResetDate: string = new Date().toDateString();

  constructor(killSwitch: KillSwitch, limits?: RiskLimits) {
    this.killSwitch = killSwitch;
    this.limits = limits ?? DEFAULT_RISK_LIMITS;
  }

  check(
    order: OrderRequest,
    balance: number,
    openPositions: Position[]
  ): RiskCheckResult {
    // Reset daily tracking at midnight
    const today = new Date().toDateString();
    if (today !== this.dailyResetDate) {
      this.dailyRealizedPnl = 0;
      this.dailyResetDate = today;
    }

    // 1. Kill switch
    if (this.killSwitch.isActive()) {
      return { ok: false, reason: 'Kill switch is active — all trading halted' };
    }

    // 2. Leverage check
    if (order.leverage > this.limits.maxLeverage) {
      return { ok: false, reason: `Leverage ${order.leverage}x exceeds max ${this.limits.maxLeverage}x` };
    }

    // 3. Balance check (for opening positions)
    if (order.action === 'open' || order.action === 'increase') {
      const requiredMargin = (order.size * order.price) / order.leverage;
      if (requiredMargin > balance) {
        return {
          ok: false,
          reason: `Insufficient margin: need $${requiredMargin.toFixed(2)}, have $${balance.toFixed(2)}`,
        };
      }
    }

    // 4. Position size limit
    const notional = order.size * order.price;
    if (notional > this.limits.maxPositionSizeUsd) {
      return {
        ok: false,
        reason: `Position size $${notional.toFixed(2)} exceeds max $${this.limits.maxPositionSizeUsd.toFixed(2)}`,
      };
    }

    // 5. Concurrent positions limit (only for new positions)
    if (order.action === 'open') {
      const botPositions = openPositions.filter((p) => p.botId === order.botId);
      if (botPositions.length >= this.limits.maxConcurrentPositions) {
        return {
          ok: false,
          reason: `Max concurrent positions (${this.limits.maxConcurrentPositions}) reached`,
        };
      }
    }

    // 6. Daily loss limit
    if (this.dailyRealizedPnl <= -this.limits.maxDailyLossUsd) {
      return {
        ok: false,
        reason: `Daily loss limit reached: $${Math.abs(this.dailyRealizedPnl).toFixed(2)} >= $${this.limits.maxDailyLossUsd.toFixed(2)}`,
      };
    }

    // 7. Rate limiting
    const rateResult = this.checkRateLimit(order.botId);
    if (!rateResult.ok) return rateResult;

    return { ok: true };
  }

  recordTrade(pnl: number): void {
    this.dailyRealizedPnl += pnl;
  }

  getDailyPnl(): number {
    return this.dailyRealizedPnl;
  }

  private checkRateLimit(botId: string): RiskCheckResult {
    const now = Date.now();
    const stamps = this.orderTimestamps.get(botId) ?? [];
    const recent = stamps.filter((t) => now - t < 60_000);

    if (recent.length >= this.limits.maxOrdersPerMinute) {
      return {
        ok: false,
        reason: `Rate limit: ${this.limits.maxOrdersPerMinute} orders/minute exceeded`,
      };
    }

    recent.push(now);
    this.orderTimestamps.set(botId, recent);
    return { ok: true };
  }
}
