import { KillSwitch } from './kill-switch';

/**
 * Drawdown Monitor
 *
 * Tracks portfolio equity over time and triggers kill switch
 * if drawdown exceeds the configured threshold.
 */
export class DrawdownMonitor {
  private peakEquity: number;
  private currentEquity: number;
  private dailyStartEquity: number;
  private dailyResetDate: string;
  private readonly maxDrawdownPct: number;
  private readonly maxDailyLossUsd: number;
  private readonly killSwitch: KillSwitch;

  constructor(
    initialEquity: number,
    maxDrawdownPct: number,
    maxDailyLossUsd: number,
    killSwitch: KillSwitch
  ) {
    this.peakEquity = initialEquity;
    this.currentEquity = initialEquity;
    this.dailyStartEquity = initialEquity;
    this.dailyResetDate = new Date().toDateString();
    this.maxDrawdownPct = maxDrawdownPct;
    this.maxDailyLossUsd = maxDailyLossUsd;
    this.killSwitch = killSwitch;
  }

  update(equity: number): void {
    this.currentEquity = equity;

    // Update peak
    if (equity > this.peakEquity) {
      this.peakEquity = equity;
    }

    // Reset daily tracking at midnight
    const today = new Date().toDateString();
    if (today !== this.dailyResetDate) {
      this.dailyStartEquity = equity;
      this.dailyResetDate = today;
    }

    // Check drawdown from peak
    const drawdownPct = this.getDrawdownPct();
    if (drawdownPct >= this.maxDrawdownPct) {
      this.killSwitch.activate(
        `Max drawdown breached: ${(drawdownPct * 100).toFixed(1)}% >= ${(this.maxDrawdownPct * 100).toFixed(1)}%`
      );
    }

    // Check daily loss
    const dailyLoss = this.getDailyLoss();
    if (dailyLoss >= this.maxDailyLossUsd) {
      this.killSwitch.activate(
        `Daily loss limit breached: $${dailyLoss.toFixed(2)} >= $${this.maxDailyLossUsd.toFixed(2)}`
      );
    }
  }

  getDrawdownPct(): number {
    if (this.peakEquity <= 0) return 0;
    return (this.peakEquity - this.currentEquity) / this.peakEquity;
  }

  getDailyLoss(): number {
    return Math.max(0, this.dailyStartEquity - this.currentEquity);
  }

  getDailyPnl(): number {
    return this.currentEquity - this.dailyStartEquity;
  }

  getStats(): {
    peakEquity: number;
    currentEquity: number;
    drawdownPct: number;
    dailyPnl: number;
    dailyLoss: number;
  } {
    return {
      peakEquity: this.peakEquity,
      currentEquity: this.currentEquity,
      drawdownPct: this.getDrawdownPct(),
      dailyPnl: this.getDailyPnl(),
      dailyLoss: this.getDailyLoss(),
    };
  }
}
