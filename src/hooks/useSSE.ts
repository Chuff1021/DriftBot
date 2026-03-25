'use client';

import { useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/store';

export function useSSE() {
  const eventSourceRef = useRef<EventSource | null>(null);
  const { setPrice, addTrade, setEngineStatus, addEquityPoint, updateBot } = useAppStore();

  useEffect(() => {
    const es = new EventSource('/api/stream');
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const { type, data } = JSON.parse(event.data);

        switch (type) {
          case 'price_update':
            setPrice(data.pair, data.price);
            break;
          case 'trade_executed':
            addTrade(data);
            break;
          case 'engine_status':
            setEngineStatus(data.status);
            break;
          case 'equity_snapshot':
            addEquityPoint({ timestamp: Date.now(), equity: data.equity });
            break;
          case 'bot_status_change':
            updateBot(data.botId, { status: data.status });
            break;
        }
      } catch {
        // Ignore parse errors (heartbeats, etc.)
      }
    };

    es.onerror = () => {
      // Will auto-reconnect
    };

    return () => {
      es.close();
    };
  }, [setPrice, addTrade, setEngineStatus, addEquityPoint, updateBot]);
}
