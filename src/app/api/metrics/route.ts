import { NextRequest, NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function GET(request: NextRequest) {
  const engine = getEngine();
  const botId = request.nextUrl.searchParams.get('botId') ?? null;

  const equityCurve = engine.metricsStore.getEquityCurve(botId);
  const latest = engine.metricsStore.getLatest(botId);

  return NextResponse.json({
    equityCurve,
    latest,
  });
}
