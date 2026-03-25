import { NextRequest, NextResponse } from 'next/server';
import { getEngine } from '@/engine';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const engine = getEngine();
  const bot = engine.botStore.getById(id);
  if (!bot) return NextResponse.json({ error: 'Bot not found' }, { status: 404 });
  return NextResponse.json(bot);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const engine = getEngine();
  engine.botStore.update(id, body);
  const bot = engine.botStore.getById(id);
  return NextResponse.json(bot);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const engine = getEngine();
  engine.deleteBotById(id);
  return NextResponse.json({ success: true });
}
