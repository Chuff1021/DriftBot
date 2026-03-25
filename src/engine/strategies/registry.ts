import type { StrategyType } from '@/lib/types';
import type { StrategyInterface } from './types';
import { MomentumStrategy } from './momentum-strategy';
import { GridStrategy } from './grid-strategy';
import { MeanReversionStrategy } from './mean-reversion-strategy';
import { DCAStrategy } from './dca-strategy';
import { FundingArbStrategy } from './funding-arb-strategy';

type StrategyConstructor = new () => StrategyInterface;

export const STRATEGY_REGISTRY: Record<StrategyType, StrategyConstructor> = {
  momentum: MomentumStrategy,
  grid: GridStrategy,
  mean_reversion: MeanReversionStrategy,
  dca: DCAStrategy,
  funding_arb: FundingArbStrategy,
};

export function createStrategy(type: StrategyType): StrategyInterface {
  const Ctor = STRATEGY_REGISTRY[type];
  if (!Ctor) throw new Error(`Unknown strategy type: ${type}`);
  return new Ctor();
}
