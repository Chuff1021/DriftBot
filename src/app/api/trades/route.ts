import { NextRequest, NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function GET(request: NextRequest) {
  const engine = getEngine();
  const botId = request.nextUrl.searchParams.get('botId');
  const limit = parseInt(request.nextUrl.searchParams.get('limit') ?? '200');

  const trades = botId
    ? engine.tradeStore.getByBot(botId, limit)
    : engine.tradeStore.getAll(limit);

  return NextResponse.json(trades);
}
