'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import PerformanceMetrics from '@/components/dashboard/PerformanceMetrics';
import EquityCurve from '@/components/dashboard/EquityCurve';
import ActiveBotsPanel from '@/components/dashboard/ActiveBotsPanel';
import RecentTradesTable from '@/components/dashboard/RecentTradesTable';
import MarketOverview from '@/components/dashboard/MarketOverview';

export default function DashboardPage() {
  const { setBots, setTrades, setEquityCurve, setEngineStatus, setMetrics } = useAppStore();

  // Load initial data from APIs
  useEffect(() => {
    async function loadData() {
      try {
        const [botsRes, tradesRes, metricsRes, engineRes] = await Promise.all([
          fetch('/api/bots'),
          fetch('/api/trades?limit=50'),
          fetch('/api/metrics'),
          fetch('/api/engine/status'),
        ]);

        const bots = await botsRes.json();
        const trades = await tradesRes.json();
        const metrics = await metricsRes.json();
        const engine = await engineRes.json();

        if (Array.isArray(bots)) setBots(bots);
        if (Array.isArray(trades)) setTrades(trades);
        if (metrics.equityCurve) setEquityCurve(metrics.equityCurve);
        if (metrics.latest) {
          setMetrics({
            equity: metrics.latest.equityUsd,
            dailyPnl: metrics.latest.realizedPnl,
            drawdownPct: metrics.latest.drawdownPct,
          });
        }
        if (engine.status) setEngineStatus(engine.status);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      }
    }

    loadData();
    // Refresh every 10 seconds
    const interval = setInterval(loadData, 10_000);
    return () => clearInterval(interval);
  }, [setBots, setTrades, setEquityCurve, setEngineStatus, setMetrics]);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
          Dashboard
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Overview of your trading performance and active bots
        </p>
      </div>

      {/* Performance Metrics Row */}
      <PerformanceMetrics />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Equity Curve + Trades */}
        <div className="lg:col-span-2 space-y-6">
          <EquityCurve />
          <RecentTradesTable />
        </div>

        {/* Right: Bots + Markets */}
        <div className="space-y-6">
          <ActiveBotsPanel />
          <MarketOverview />
        </div>
      </div>
    </div>
  );
}
