import { NextResponse } from 'next/server';
import { getEngine } from '@/engine';
import { DEFAULT_PAIRS } from '@/lib/constants';

export async function GET() {
  const engine = getEngine();
  const prices: Record<string, number | null> = {};

  for (const pair of DEFAULT_PAIRS) {
    prices[pair] = engine.getCurrentPrice(pair);
  }

  return NextResponse.json(prices);
}
