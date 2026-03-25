import { NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function POST() {
  try {
    const engine = getEngine();
    await engine.start();
    return NextResponse.json({ status: 'running' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
