import { useState } from 'react';
import { formatCompactRupiah, formatPercent, formatRupiah } from '../lib/format.ts';
import type {
  CostSlice,
  TopProductPerformance,
  TrendBucket,
} from '../lib/profitAnalyzer.ts';

interface TrendComparisonChartProps {
  data: TrendBucket[];
  compact?: boolean;
}

export function TrendComparisonChart({ data, compact = false }: TrendComparisonChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const hasValues = data.some(
    (d) => d.revenue > 0 || d.hpp > 0 || d.expenses > 0 || d.netProfit !== 0
  );

  if (data.length === 0 || !hasValues) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500 dark:border-slate-700/80 dark:bg-[#0E1A2B]/60 dark:text-slate-400">
        Belum ada pergerakan omzet atau biaya pada periode ini.
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.revenue, d.totalCost, Math.abs(d.netProfit)])
  );
  const niceMax = roundUpNice(maxVal);

  const height = compact ? 210 : 250;
  const padTop = 18;
  const padBottom = 30;
  const padLeft = 58;
  const padRight = 14;
  const plotWidth = Math.max(420, data.length * 64);
  const svgWidth = padLeft + plotWidth + padRight;
  const plotHeight = height - padTop - padBottom;

  const yFor = (value: number) => padTop + plotHeight - (Math.max(0, value) / niceMax) * plotHeight;
  const slotWidth = plotWidth / data.length;
  const barWidth = Math.max(8, Math.min(18, slotWidth * 0.24));
  const selected = activeIndex !== null ? data[activeIndex] : null;

  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#2563EB]" />
            Omzet
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#94A3B8] dark:bg-slate-500" />
            HPP + Beban
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0E8A5F]" />
            Laba Bersih
          </span>
        </div>

        {selected && (
          <div className="font-num flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-700 dark:text-slate-200">
            <span className="font-sans font-semibold">{selected.label}:</span>
            <span className="text-[#2563EB] dark:text-sky-400">
              {formatRupiah(selected.revenue)}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Biaya {formatRupiah(selected.totalCost)}
            </span>
            <span
              className={
                selected.netProfit >= 0
                  ? 'font-semibold text-[#0E8A5F] dark:text-emerald-400'
                  : 'font-semibold text-[#BE123C] dark:text-rose-400'
              }
            >
              Laba {formatRupiah(selected.netProfit)}
            </span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${height}`}
          className="h-auto w-full min-w-[440px]"
          role="img"
          aria-label="Grafik perbandingan omzet, total biaya, dan laba bersih"
        >
          {yTicks.map((ratio) => {
            const val = niceMax * ratio;
            const y = padTop + plotHeight - plotHeight * ratio;
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="1"
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] dark:fill-slate-500"
                >
                  {formatCompactRupiah(val)}
                </text>
              </g>
            );
          })}

          {data.map((bucket, idx) => {
            const centerX = padLeft + slotWidth * idx + slotWidth / 2;
            const isActive = activeIndex === idx;
            const revY = yFor(bucket.revenue);
            const costY = yFor(bucket.totalCost);
            const profitY = yFor(Math.max(0, bucket.netProfit));
            const baseY = padTop + plotHeight;

            return (
              <g
                key={bucket.key}
                className="cursor-pointer"
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                onClick={() => setActiveIndex((prev) => (prev === idx ? null : idx))}
              >
                <rect
                  x={padLeft + slotWidth * idx + 2}
                  y={padTop}
                  width={Math.max(4, slotWidth - 4)}
                  height={plotHeight}
                  rx="6"
                  className={
                    isActive
                      ? 'fill-slate-100/90 dark:fill-slate-800/70'
                      : 'fill-transparent'
                  }
                />
                {/* Revenue */}
                <rect
                  x={centerX - barWidth * 1.5 - 2}
                  y={revY}
                  width={barWidth}
                  height={Math.max(bucket.revenue > 0 ? 2 : 0, baseY - revY)}
                  rx="2.5"
                  fill="#2563EB"
                />
                {/* Total cost */}
                <rect
                  x={centerX - barWidth * 0.5}
                  y={costY}
                  width={barWidth}
                  height={Math.max(bucket.totalCost > 0 ? 2 : 0, baseY - costY)}
                  rx="2.5"
                  className="fill-slate-400 dark:fill-slate-500"
                />
                {/* Net profit (positive emerald, loss crimson bar marker) */}
                <rect
                  x={centerX + barWidth * 0.5 + 2}
                  y={bucket.netProfit >= 0 ? profitY : yFor(Math.abs(bucket.netProfit))}
                  width={barWidth}
                  height={
                    bucket.netProfit !== 0
                      ? Math.max(
                          2,
                          baseY -
                            (bucket.netProfit >= 0
                              ? profitY
                              : yFor(Math.abs(bucket.netProfit)))
                        )
                      : 0
                  }
                  rx="2.5"
                  fill={bucket.netProfit >= 0 ? '#0E8A5F' : '#BE123C'}
                />
                <text
                  x={centerX}
                  y={height - 10}
                  textAnchor="middle"
                  className={`text-[10px] ${
                    isActive
                      ? 'fill-[#0F2744] font-semibold dark:fill-white'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {bucket.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface CostCompositionDonutProps {
  slices: CostSlice[];
}

export function CostCompositionDonut({ slices }: CostCompositionDonutProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  if (slices.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500 dark:border-slate-700/80 dark:bg-[#0E1A2B]/60 dark:text-slate-400">
        Belum ada catatan HPP atau beban usaha pada periode ini.
      </div>
    );
  }

  const total = slices.reduce((sum, s) => sum + s.amount, 0);
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const focused = slices.find((s) => s.id === activeId) ?? null;

  return (
    <div className="grid items-center gap-6 sm:grid-cols-12">
      <div className="relative mx-auto flex h-44 w-44 items-center justify-center sm:col-span-5">
        <svg viewBox="0 0 176 176" className="h-full w-full -rotate-90" role="img" aria-label="Komposisi biaya HPP dan beban operasional">
          <circle
            cx="88"
            cy="88"
            r={radius}
            fill="none"
            strokeWidth="22"
            className="stroke-slate-100 dark:stroke-slate-800"
          />
          {slices.map((slice) => {
            const fraction = total > 0 ? slice.amount / total : 0;
            const dash = fraction * circumference;
            const offset = -cumulative * circumference;
            cumulative += fraction;
            const isDimmed = activeId !== null && activeId !== slice.id;

            return (
              <circle
                key={slice.id}
                cx="88"
                cy="88"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={activeId === slice.id ? 26 : 22}
                strokeDasharray={`${Math.max(1, dash - 1.2)} ${circumference}`}
                strokeDashoffset={offset}
                className="cursor-pointer transition-all duration-150"
                style={{ opacity: isDimmed ? 0.35 : 1 }}
                onMouseEnter={() => setActiveId(slice.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId((prev) => (prev === slice.id ? null : slice.id))}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
          <span className="line-clamp-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
            {focused ? focused.label : 'Total Biaya'}
          </span>
          <span className="font-num mt-0.5 text-sm font-bold text-[#0F172A] dark:text-white">
            {formatCompactRupiah(focused ? focused.amount : total)}
          </span>
          {focused && (
            <span className="font-num text-[11px] font-semibold text-[#2563EB] dark:text-sky-400">
              {formatPercent(focused.percent)}
            </span>
          )}
        </div>
      </div>

      <ul className="divide-y divide-slate-100 sm:col-span-7 dark:divide-slate-800">
        {slices.map((slice) => {
          const isActive = activeId === slice.id;
          return (
            <li key={slice.id}>
              <button
                type="button"
                onMouseEnter={() => setActiveId(slice.id)}
                onMouseLeave={() => setActiveId(null)}
                onClick={() => setActiveId((prev) => (prev === slice.id ? null : slice.id))}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left text-xs transition ${
                  isActive ? 'bg-slate-50 dark:bg-slate-800/60' : ''
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {slice.label}
                  </span>
                </span>
                <span className="font-num shrink-0 text-right">
                  <span className="font-semibold text-[#0F172A] dark:text-white">
                    {formatRupiah(slice.amount)}
                  </span>
                  <span className="ml-2 text-slate-400">{formatPercent(slice.percent)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface TopProductsBarChartProps {
  items: TopProductPerformance[];
}

export function TopProductsBarChart({ items }: TopProductsBarChartProps) {
  if (items.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center text-sm text-slate-500 dark:border-slate-700/80 dark:bg-[#0E1A2B]/60 dark:text-slate-400">
        Belum ada produk terjual pada periode yang dipilih.
      </div>
    );
  }

  const maxProfit = Math.max(1, ...items.map((i) => Math.abs(i.grossProfit)));

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const widthPct = Math.max(4, Math.min(100, (Math.abs(item.grossProfit) / maxProfit) * 100));
        const positive = item.grossProfit >= 0;
        return (
          <div key={item.productId} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <div className="min-w-0">
                <span className="truncate font-semibold text-[#0F172A] dark:text-white">
                  {item.productName}
                </span>
                <span className="ml-2 text-slate-500 dark:text-slate-400">
                  {item.qtySold} {item.unitLabel} · Margin {formatPercent(item.marginPercent)}
                </span>
              </div>
              <span
                className={`font-num shrink-0 font-semibold ${
                  positive
                    ? 'text-[#0E8A5F] dark:text-emerald-400'
                    : 'text-[#BE123C] dark:text-rose-400'
                }`}
              >
                {formatRupiah(item.grossProfit)}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  positive ? 'bg-[#0F2744] dark:bg-[#60A5FA]' : 'bg-[#BE123C]'
                }`}
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function roundUpNice(value: number): number {
  if (value <= 0) return 1000;
  const exp = 10 ** Math.floor(Math.log10(value));
  const frac = value / exp;
  const niceFrac = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return niceFrac * exp;
}
