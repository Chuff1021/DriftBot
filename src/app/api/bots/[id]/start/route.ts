import { NextRequest, NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const engine = getEngine();
    await engine.startBotById(id);
    return NextResponse.json({ status: 'running' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
