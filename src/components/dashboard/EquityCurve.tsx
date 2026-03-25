'use client';

import { useEffect, useRef } from 'react';
import { useAppStore } from '@/lib/store';

export default function EquityCurve() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { equityCurve } = useAppStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || equityCurve.length < 2) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);

    const w = rect.width;
    const h = rect.height;
    const pad = { top: 20, right: 10, bottom: 30, left: 60 };

    // Clear
    ctx.clearRect(0, 0, w, h);

    const values = equityCurve.map((p) => p.equity);
    const minVal = Math.min(...values) * 0.998;
    const maxVal = Math.max(...values) * 1.002;
    const range = maxVal - minVal || 1;

    // Draw grid lines
    ctx.strokeStyle = 'rgba(43, 47, 54, 0.5)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (h - pad.top - pad.bottom) * (i / 4);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();

      // Y labels
      const val = maxVal - (range * i) / 4;
      ctx.fillStyle = '#848E9C';
      ctx.font = '10px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`$${val.toFixed(0)}`, pad.left - 8, y + 3);
    }

    // Draw line
    const isProfit = values[values.length - 1] >= values[0];
    const lineColor = isProfit ? '#00C076' : '#F6465D';

    ctx.beginPath();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    for (let i = 0; i < equityCurve.length; i++) {
      const x = pad.left + ((w - pad.left - pad.right) * i) / (equityCurve.length - 1);
      const y = pad.top + ((maxVal - equityCurve[i].equity) / range) * (h - pad.top - pad.bottom);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Fill gradient
    const lastX = pad.left + ((w - pad.left - pad.right) * (equityCurve.length - 1)) / (equityCurve.length - 1);
    ctx.lineTo(lastX, h - pad.bottom);
    ctx.lineTo(pad.left, h - pad.bottom);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
    gradient.addColorStop(0, isProfit ? 'rgba(0, 192, 118, 0.15)' : 'rgba(246, 70, 93, 0.15)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fill();

  }, [equityCurve]);

  const hasData = equityCurve.length >= 2;

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Equity Curve
        </h3>
        {hasData && (
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {equityCurve.length} data points
          </span>
        )}
      </div>
      {hasData ? (
        <canvas
          ref={canvasRef}
          className="w-full"
          style={{ height: '200px' }}
        />
      ) : (
        <div className="flex items-center justify-center" style={{ height: '200px', color: 'var(--text-secondary)' }}>
          <div className="text-center">
            <div className="text-2xl mb-2">📈</div>
            <div className="text-sm">Start trading to see your equity curve</div>
          </div>
        </div>
      )}
    </div>
  );
}
