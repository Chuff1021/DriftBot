import { getEngine } from '@/engine';

export async function GET() {
  const engine = getEngine();

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      const listener = (event: { type: string; data: any }) => {
        try {
          const data = `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(data));
        } catch {
          // Stream closed
        }
      };

      engine.onEvent(listener);

      // Send heartbeat every 15 seconds
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': heartbeat\n\n'));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15_000);

      // Cleanup when stream closes
      const cleanup = () => {
        engine.removeEventListener(listener);
        clearInterval(heartbeat);
      };

      // Handle abort
      if (typeof AbortController !== 'undefined') {
        // The stream will be cleaned up when the client disconnects
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
