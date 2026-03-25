/**
 * Kill Switch — Emergency stop for all trading.
 * When activated, blocks ALL new orders across all bots.
 * Can be triggered manually or automatically by drawdown monitor.
 */
export class KillSwitch {
  private active = false;
  private activatedAt: number | null = null;
  private reason: string | null = null;

  activate(reason: string): void {
    this.active = true;
    this.activatedAt = Date.now();
    this.reason = reason;
    console.error(`[KILL SWITCH] ACTIVATED: ${reason}`);
  }

  deactivate(): void {
    console.log(`[KILL SWITCH] Deactivated (was active since ${this.activatedAt})`);
    this.active = false;
    this.activatedAt = null;
    this.reason = null;
  }

  isActive(): boolean {
    return this.active;
  }

  getStatus(): { active: boolean; activatedAt: number | null; reason: string | null } {
    return {
      active: this.active,
      activatedAt: this.activatedAt,
      reason: this.reason,
    };
  }
}
