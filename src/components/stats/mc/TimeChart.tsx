"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Area, Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ChartKind, ChartSeries } from "./types";
import { AXIS, OTHER_KEY, AreaIcon, BarIcon, Card, ChartTooltip, GRID, Legend, LineIcon, Segmented, formatCompact, formatNumber } from "./ui";

const KINDS: { value: ChartKind; label: ReactNode }[] = [
  { value: "line", label: <><LineIcon />Line</> },
  { value: "area", label: <><AreaIcon />Area</> },
  { value: "bar", label: <><BarIcon />Bar</> },
];

type Row = Record<string, number | string>;

export default function TimeChart({ title, subtitle, controls, series, ticks, labels, defaultKind = "line", formatValue = formatNumber, formatAxis = formatCompact, showTotal = true, loading, empty = "No data for this selection", domainMax }: {
  title: string;
  subtitle?: ReactNode;
  controls?: ReactNode;
  series: ChartSeries[];
  /** Short axis label per point */
  ticks: string[];
  /** Tooltip heading per point */
  labels: string[];
  defaultKind?: ChartKind;
  formatValue?: (value: number) => string;
  formatAxis?: (value: number) => string;
  showTotal?: boolean;
  loading?: boolean;
  empty?: string;
  domainMax?: number;
}) {
  const [kind, setKind] = useState<ChartKind>(defaultKind);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const visible = series.filter((s) => !hidden.has(s.key));
  const data = useMemo<Row[]>(() => ticks.map((tick, i) => {
    const row: Row = { tick, i };
    for (const s of series) row[s.key] = s.values[i] ?? 0;
    return row;
  }), [series, ticks]);

  const toggle = (key: string) => setHidden((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });

  const stacked = kind !== "line";
  return (
    <Card
      title={title}
      subtitle={subtitle}
      actions={<>{controls}<Segmented options={KINDS} value={kind} onChange={setKind} /></>}
      bodyClass="flex flex-col gap-5 p-5"
    >
      <Legend series={series} hidden={hidden} onToggle={toggle} />
      <div className={`relative h-80 w-full transition-opacity ${loading ? "opacity-50" : ""}`}>
        {series.length === 0 && !loading ? <p className="absolute inset-0 flex items-center justify-center text-sm text-mr-secondary">{empty}</p> : null}
        {mounted && series.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 800, height: 320 }}>
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="15%">
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="tick" stroke={AXIS} tickLine={false} axisLine={false} fontSize={12} minTickGap={28} />
              <YAxis width={52} tickFormatter={formatAxis} stroke={AXIS} tickLine={false} axisLine={false} fontSize={12} domain={domainMax ? [0, domainMax] : [0, "auto"]} allowDataOverflow={!!domainMax} />
              <Tooltip
                cursor={kind === "bar" ? { fill: "rgba(255,255,255,0.04)" } : { stroke: AXIS, strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as Row | undefined;
                  if (!active || !row) return null;
                  const index = row.i as number;
                  const rows = visible.map((s) => ({ name: s.name, color: s.color, other: s.key === OTHER_KEY, raw: s.values[index] ?? 0 }))
                    .filter((r) => r.raw > 0).sort((a, b) => Number(a.other) - Number(b.other) || b.raw - a.raw);
                  const total = rows.reduce((sum, r) => sum + r.raw, 0);
                  return <ChartTooltip label={labels[index]} total={showTotal ? formatValue(total) : undefined} rows={rows.map((r) => ({ ...r, value: formatValue(r.raw) }))} />;
                }}
              />
              {visible.map((s) => {
                const common = { dataKey: s.key, name: s.name, isAnimationActive: false };
                if (kind === "bar") return <Bar key={s.key} {...common} stackId="s" fill={s.color} />;
                if (kind === "area") return <Area key={s.key} {...common} type="monotone" stackId={stacked ? "s" : undefined} stroke={s.color} strokeWidth={2} fill={s.color} fillOpacity={0.18} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />;
                return <Line key={s.key} {...common} type="monotone" stroke={s.color} strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 0 }} />;
              })}
            </ComposedChart>
          </ResponsiveContainer>
        ) : null}
      </div>
    </Card>
  );
}
