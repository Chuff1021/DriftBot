/**
 * Position Sizer — Half-Kelly Criterion
 *
 * Full Kelly: f* = (W * R - (1-W)) / R
 *   where W = win rate, R = avg win / avg loss
 *
 * We use HALF Kelly for safety (reduces volatility significantly).
 * Result is capped at 20% of account balance.
 */
export class PositionSizer {
  /**
   * Calculate position size in USD using Half-Kelly
   */
  static calculate(params: {
    accountBalance: number;
    winRate: number;         // 0-1
    avgWin: number;          // average winning trade USD
    avgLoss: number;         // average losing trade USD (positive number)
    entryPrice: number;
    stopLossPrice: number;
    leverage: number;
    maxPositionPct: number;  // max % of account (e.g., 0.20 for 20%)
  }): { sizeUsd: number; sizeBase: number; kellyPct: number } {
    const { accountBalance, winRate, avgWin, avgLoss, entryPrice, stopLossPrice, leverage, maxPositionPct } = params;

    // Kelly Criterion
    let kellyPct: number;
    if (avgLoss <= 0 || winRate <= 0) {
      kellyPct = 0.02; // Default 2% if no history
    } else {
      const R = avgWin / avgLoss;
      const fullKelly = (winRate * R - (1 - winRate)) / R;
      kellyPct = Math.max(0, fullKelly / 2); // Half Kelly
    }

    // Risk-based sizing: how much to risk = kelly% of balance
    const riskUsd = accountBalance * Math.min(kellyPct, 0.02); // Cap risk at 2%

    // Position size from stop distance
    const stopDistance = Math.abs(entryPrice - stopLossPrice);
    let sizeUsd: number;

    if (stopDistance > 0) {
      sizeUsd = (riskUsd / stopDistance) * entryPrice;
    } else {
      // No stop loss defined — use fixed percentage
      sizeUsd = accountBalance * kellyPct;
    }

    // Apply leverage
    const maxByCapital = accountBalance * leverage * maxPositionPct;
    sizeUsd = Math.min(sizeUsd, maxByCapital);

    // Minimum trade size
    sizeUsd = Math.max(sizeUsd, 5); // At least $5

    const sizeBase = entryPrice > 0 ? sizeUsd / entryPrice : 0;

    return { sizeUsd, sizeBase, kellyPct };
  }

  /**
   * Simple fixed-percentage sizing (for strategies without stop losses)
   */
  static fixedPercentage(
    accountBalance: number,
    percentage: number,
    entryPrice: number,
    leverage: number = 1
  ): { sizeUsd: number; sizeBase: number } {
    const sizeUsd = Math.min(
      accountBalance * percentage * leverage,
      accountBalance * leverage * 0.2 // Max 20% of leveraged capital
    );
    const sizeBase = entryPrice > 0 ? sizeUsd / entryPrice : 0;
    return { sizeUsd, sizeBase };
  }
}
