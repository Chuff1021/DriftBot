'use client';

import PerformanceMetrics from '@/components/dashboard/PerformanceMetrics';
import EquityCurve from '@/components/dashboard/EquityCurve';
import ActiveBotsPanel from '@/components/dashboard/ActiveBotsPanel';
import RecentTradesTable from '@/components/dashboard/RecentTradesTable';
import MarketOverview from '@/components/dashboard/MarketOverview';

export default function DashboardPage() {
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
