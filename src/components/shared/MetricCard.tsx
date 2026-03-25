'use client';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  color?: string;
  icon?: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
}

export default function MetricCard({ title, value, subtitle, color, icon, trend }: MetricCardProps) {
  const trendColor = trend === 'up' ? 'var(--profit)' : trend === 'down' ? 'var(--loss)' : 'var(--text-secondary)';

  return (
    <div className="glass-card p-4 animate-slide-up">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
          {title}
        </span>
        {icon && <span style={{ color: 'var(--text-secondary)' }}>{icon}</span>}
      </div>
      <div className="text-xl font-bold" style={{ color: color ?? 'var(--text-primary)' }}>
        {value}
      </div>
      {subtitle && (
        <div className="text-xs mt-1" style={{ color: trendColor }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}
