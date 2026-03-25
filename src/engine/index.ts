import { Engine } from './engine';
import { PaperAdapter } from './execution/paper-adapter';
import { DriftAdapter } from './execution/drift-adapter';
import { PriceFeed } from './data/price-feed';
import { DEFAULT_TICK_INTERVAL_MS, DEFAULT_RPC_URL, DEFAULT_PAIRS } from '@/lib/constants';

/**
 * Engine Singleton
 *
 * The engine runs as a singleton on the server side.
 * Paper mode by default — live mode requires explicit configuration.
 * Auto-starts with live price feeds on first access.
 */
let engineInstance: Engine | null = null;
let priceFeed: PriceFeed | null = null;
let autoStarted = false;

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

    // Wire up real price feed for paper mode
    if (mode !== 'live') {
      priceFeed = new PriceFeed(DEFAULT_PAIRS, 5_000);
      const paperVenue = venue as PaperAdapter;

      priceFeed.onPrice((pair, price) => {
        paperVenue.feedPrice(pair, price);
        // Also generate a simulated funding rate (small random value)
        const simulatedRate = (Math.random() - 0.5) * 0.002; // ±0.1%
        paperVenue.feedFundingRate(pair, simulatedRate);
      });
    }

    // Auto-start engine + price feed
    if (!autoStarted) {
      autoStarted = true;
      (async () => {
        try {
          if (priceFeed) await priceFeed.start();
          await engineInstance!.start();
          console.log('[INIT] Engine auto-started with live price feeds');
        } catch (err) {
          console.error('[INIT] Auto-start failed:', err);
        }
      })();
    }
  }

  return engineInstance;
}

export function resetEngine(): void {
  if (priceFeed) {
    priceFeed.stop();
    priceFeed = null;
  }
  if (engineInstance) {
    engineInstance.stop();
    engineInstance = null;
  }
  autoStarted = false;
}

export { Engine } from './engine';
export { PaperAdapter } from './execution/paper-adapter';
export { DriftAdapter } from './execution/drift-adapter';
