import { Engine } from './engine';
import { PaperAdapter } from './execution/paper-adapter';
import { DriftAdapter } from './execution/drift-adapter';
import { DEFAULT_TICK_INTERVAL_MS, DEFAULT_RPC_URL } from '@/lib/constants';

/**
 * Engine Singleton
 *
 * The engine runs as a singleton on the server side.
 * Paper mode by default — live mode requires explicit configuration.
 */
let engineInstance: Engine | null = null;

export function getEngine(): Engine {
  if (!engineInstance) {
    const mode = process.env.TRADING_MODE ?? 'paper';
    const rpcUrl = process.env.RPC_URL ?? DEFAULT_RPC_URL;
    const initialBalance = parseFloat(process.env.INITIAL_BALANCE ?? '1000');
    const tickInterval = parseInt(process.env.TICK_INTERVAL_MS ?? String(DEFAULT_TICK_INTERVAL_MS));

    let venue;
    if (mode === 'live') {
      venue = new DriftAdapter(rpcUrl);
    } else {
      venue = new PaperAdapter(initialBalance);
    }

    engineInstance = new Engine(venue, tickInterval, initialBalance);
  }

  return engineInstance;
}

export function resetEngine(): void {
  if (engineInstance) {
    engineInstance.stop();
    engineInstance = null;
  }
}

export { Engine } from './engine';
export { PaperAdapter } from './execution/paper-adapter';
export { DriftAdapter } from './execution/drift-adapter';
