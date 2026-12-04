"use client";

import { useState } from "react";
import { cx } from "@/lib/format";

/** Categorical slots (validated reference palette, first three = all-pairs safe). */
export const SERIES = ["#0f7d5c", "#b9781f", "#3a6fc4"];
const BRAND = "#2c745a";

/** Single-series vertical bar chart with hover tooltips and an accessible table fallback. */
export function BarChart({ data, format = (v) => String(v), height = 180, color = BRAND, label }: { data: { label: string; value: number }[]; format?: (v: number) => string; height?: number; color?: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const w = 100 / data.length;
  return (
    <figure className="w-full">
      <div className="relative" style={{ height }}>
        <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-full w-full" role="img" aria-label={label}>
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} stroke="#eeeae2" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          ))}
          {data.map((d, i) => {
            const h = (d.value / max) * (height - 8);
            return (
              <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <rect x={i * w} y={0} width={w} height={height} fill="transparent" />
                <rect x={i * w + w * 0.18} y={height - h} width={w * 0.64} height={h} rx="1.2" fill={color} opacity={hover === null || hover === i ? 1 : 0.45} />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lift" style={{ left: `${(hover + 0.5) * w}%` }}>
            <span className="text-ink-300">{data[hover].label}</span> <span className="font-semibold">{format(data[hover].value)}</span>
          </div>
        )}
      </div>
      <div className="mt-2 flex text-[10px] text-ink-500">
        {data.map((d) => (
          <span key={d.label} className="truncate text-center max-sm:px-0.5 max-sm:whitespace-normal max-sm:leading-tight max-sm:hyphens-auto max-sm:[overflow-wrap:anywhere]" style={{ width: `${w}%` }}>
            {d.label}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        {label}: {data.map((d) => `${d.label} ${format(d.value)}`).join(", ")}
      </figcaption>
    </figure>
  );
}

/** Horizontal bars — best for ranked categories with long labels. */
export function HBars({ data, format = (v) => String(v), color = BRAND, max: maxIn }: { data: { label: string; value: number; note?: string }[]; format?: (v: number) => string; color?: string; max?: number }) {
  const max = maxIn ?? Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="group">
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate font-medium text-ink-700">{d.label}</span>
            <span className="shrink-0 font-semibold text-ink-900">
              {format(d.value)} {d.note && <span className="font-normal text-ink-500">{d.note}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full transition-all group-hover:opacity-80" style={{ width: `${(d.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Line chart (1–3 series) with crosshair tooltip and legend. */
export function LineChart({ labels, series, height = 200, format = (v) => String(v), target, label }: { labels: string[]; series: { name: string; values: number[] }[]; height?: number; format?: (v: number) => string; target?: { value: number; label: string }; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const all = series.flatMap((s) => s.values).concat(target ? [target.value] : []);
  const max = Math.max(...all) * 1.08;
  const min = Math.min(0, ...all);
  const W = 600;
  const x = (i: number) => (i / Math.max(1, labels.length - 1)) * W;
  const y = (v: number) => height - ((v - min) / (max - min || 1)) * (height - 10) - 5;
  return (
    <figure className="w-full">
      {series.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-4 text-xs text-ink-600">
          {series.map((s, i) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-full" style={{ background: SERIES[i] }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none" role="img" aria-label={label} onMouseLeave={() => setHover(null)}>
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1="0" x2={W} y1={height * g} y2={height * g} stroke="#eeeae2" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          {target && (
            <g>
              <line x1="0" x2={W} y1={y(target.value)} y2={y(target.value)} stroke="#a67d3a" strokeDasharray="6 5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            </g>
          )}
          {series.map((s, si) => (
            <path key={s.name} d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")} fill="none" stroke={series.length === 1 ? BRAND : SERIES[si]} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {series.length === 1 && <path d={`${series[0].values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ")} L${W},${height} L0,${height} Z`} fill={BRAND} opacity="0.07" />}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={height} stroke="#8e8576" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
          {labels.map((_, i) => (
            <rect key={i} x={x(i) - W / labels.length / 2} y="0" width={W / labels.length} height={height} fill="transparent" onMouseEnter={() => setHover(i)} />
          ))}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-ink-900 px-2.5 py-1.5 text-xs text-white shadow-lift" style={{ left: `${(hover / Math.max(1, labels.length - 1)) * 100}%` }}>
            <p className="text-ink-300">{labels[hover]}</p>
            {series.map((s, i) => (
              <p key={s.name} className="flex items-center gap-1.5 font-semibold">
                {series.length > 1 && <span className="h-1.5 w-3 rounded-full" style={{ background: SERIES[i] }} />}
                {series.length > 1 ? `${s.name}: ` : ""}
                {format(s.values[hover])}
              </p>
            ))}
          </div>
        )}
        {target && <span className="absolute right-0 rounded bg-gold-50 px-1.5 text-[10px] font-semibold text-gold-600" style={{ top: Math.max(0, y(target.value) - 18) }}>{target.label}</span>}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-ink-500">
        {labels.map((l, i) => (
          <span key={i} className={cx(labels.length > 8 && i % 2 ? "invisible" : "")}>{l}</span>
        ))}
      </div>
    </figure>
  );
}

export function Sparkline({ values, color = BRAND, height = 32 }: { values: number[]; color?: string; height?: number }) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const W = 100;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${height - ((v - min) / (max - min || 1)) * (height - 4) - 2}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** Segmented share bar — part-to-whole for ≤3 categories, labelled in a legend. */
export function ShareBar({ parts }: { parts: { label: string; value: number }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {parts.map((p, i) => (
          <div key={p.label} title={`${p.label}: ${p.value}`} style={{ width: `${(p.value / total) * 100}%`, background: SERIES[i % 3] }} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600">
        {parts.map((p, i) => (
          <span key={p.label} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: SERIES[i % 3] }} />
            {p.label} <span className="font-semibold text-ink-900">{Math.round((p.value / total) * 100)}%</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Radial gauge for a single KPI vs target. */
export function Gauge({ value, target, label, display }: { value: number; target: number; label: string; display: string }) {
  const pctv = Math.min(1, value / target);
  const r = 40;
  const c = Math.PI * r;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 100 58" className="w-full max-w-[160px]" role="img" aria-label={`${label}: ${display}`}>
        <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke="#eeeae2" strokeWidth="9" strokeLinecap="round" />
        <path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke={pctv >= 0.9 ? "#059669" : pctv >= 0.6 ? BRAND : "#d97706"} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${c * pctv} ${c}`} />
      </svg>
      <p className="-mt-6 text-lg font-semibold text-ink-900">{display}</p>
      <p className="mt-1 text-center text-xs text-ink-500">{label}</p>
    </div>
  );
}
