import { NextRequest, NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function GET() {
  const engine = getEngine();
  const bots = engine.botStore.getAll();
  return NextResponse.json(bots);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const engine = getEngine();

    const bot = engine.createBot({
      name: body.name,
      strategy: body.strategy,
      pair: body.pair,
      venue: body.venue ?? 'paper',
      capital: body.capital ?? 100,
      leverage: body.leverage ?? 1,
      strategyConfig: body.strategyConfig ?? {},
    });

    return NextResponse.json(bot, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
