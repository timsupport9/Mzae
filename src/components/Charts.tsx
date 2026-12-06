import React, { useState } from 'react';
import type { ChartPoint } from '../types';

export function LineChart({
  data,
  height = 200,
  color = '#0f4c81',
  valuePrefix = '',
  valueSuffix = '',
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">No series data available</p>;
  }
  const width = 520;
  const padX = 34;
  const padY = 24;
  const max = Math.max(...data.map((d) => d.value), 1);
  const stepX = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;

  const pts = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = height - padY - (d.value / max) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${height - padY} L ${pts[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} className="stroke-slate-200 dark:stroke-slate-700" strokeWidth={1} />
        <path d={areaPath} fill={color} fillOpacity={0.12} />
        <path d={linePath} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => (
          <g key={p.label + i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
            <circle cx={p.x} cy={p.y} r={hoverIdx === i ? 5.5 : 3.5} fill={color} className="stroke-white dark:stroke-slate-900" strokeWidth={2} />
            <text x={p.x} y={height - 6} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">
              {p.label.slice(0, 7)}
            </text>
          </g>
        ))}
      </svg>
      {hoverIdx !== null && pts[hoverIdx] && (
        <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums text-right">
          {pts[hoverIdx].label}: <strong className="font-semibold">{valuePrefix}{pts[hoverIdx].value.toLocaleString()}{valueSuffix}</strong>
        </div>
      )}
    </div>
  );
}

export function BarChart({
  data,
  height = 200,
  color = '#0d9488',
  valuePrefix = '',
  valueSuffix = '',
}: {
  data: ChartPoint[];
  height?: number;
  color?: string;
  valuePrefix?: string;
  valueSuffix?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) {
    return <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">No metrics recorded</p>;
  }
  const width = 520;
  const padX = 24;
  const padBottom = 26;
  const max = Math.max(...data.map((d) => d.value), 1);
  const slotW = (width - padX * 2) / data.length;
  const barW = Math.min(46, Math.max(16, slotW - 14));

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {data.map((d, i) => {
          const bh = Math.max(4, (d.value / max) * (height - padBottom - 26));
          const x = padX + i * slotW + (slotW - barW) / 2;
          const y = height - padBottom - bh;
          return (
            <g key={d.label + i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
              <rect x={x} y={y} width={barW} height={bh} rx={4} fill={color} fillOpacity={hoverIdx === i ? 1 : 0.85} />
              <text x={x + barW / 2} y={y - 6} textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[10px] tabular-nums">
                {valuePrefix}{d.value.toLocaleString()}{valueSuffix}
              </text>
              <text x={x + barW / 2} y={height - 8} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[10px]">
                {d.label.slice(0, 9)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DonutChart({
  data,
  size = 170,
}: {
  data: Array<{ label: string; value: number; color?: string }>;
  size?: number;
}) {
  const palette = ['#0f4c81', '#0d9488', '#d97706', '#4f46e5', '#64748b'];
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
  const r = size / 2 - 18;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        {data.map((d, i) => {
          const frac = Math.max(0, d.value) / total;
          const dash = frac * circ;
          const el = (
            <circle
              key={d.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color || palette[i % palette.length]}
              strokeWidth={18}
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += dash;
          return el;
        })}
        <text x={size / 2} y={size / 2 + 4} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-sm font-bold tabular-nums">
          {total.toLocaleString()}
        </text>
      </svg>
      <div className="flex flex-col gap-1.5 text-xs">
        {data.map((d, i) => (
          <div key={d.label} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color || palette[i % palette.length] }} />
            <span>{d.label}</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">({d.value})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProgressRing({ value, size = 56 }: { value: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const r = size / 2 - 6;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={5} className="stroke-slate-200 dark:stroke-slate-700" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={5}
        stroke="#0d9488"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x={size / 2} y={size / 2 + 4} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-semibold tabular-nums">
        {pct}%
      </text>
    </svg>
  );
}
