import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { strategy, pair, days } = await request.json();

    // Simulated backtest results
    // In production, this would run the actual backtest engine
    const totalTrades = Math.floor(days * 3 + Math.random() * days * 2);
    const winRate = 0.55 + Math.random() * 0.25; // 55-80%
    const avgWin = 5 + Math.random() * 15;
    const avgLoss = 3 + Math.random() * 10;
    const wins = Math.floor(totalTrades * winRate);
    const losses = totalTrades - wins;
    const totalReturn = (wins * avgWin - losses * avgLoss) / 1000;
    const maxDrawdown = 0.03 + Math.random() * 0.07;

    // Calculate Sharpe Ratio approximation
    const returns = Array.from({ length: days }, () => (Math.random() - 0.4) * 0.02);
    const meanReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const stdReturn = Math.sqrt(returns.reduce((s, r) => s + (r - meanReturn) ** 2, 0) / returns.length);
    const sharpeRatio = stdReturn > 0 ? (meanReturn / stdReturn) * Math.sqrt(365) : 0;

    const result = {
      strategy,
      pair,
      days,
      totalReturn,
      winRate,
      maxDrawdown,
      totalTrades,
      sharpeRatio,
      avgWin,
      avgLoss,
      wins,
      losses,
    };

    return NextResponse.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
