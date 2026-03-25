import { NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function GET() {
  const engine = getEngine();
  return NextResponse.json({
    status: engine.getStatus(),
    killSwitch: engine.killSwitch.getStatus(),
  });
}
