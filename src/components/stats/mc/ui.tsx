"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ChartSeries, Counts, Interval } from "./types";

export const PALETTE = ["#1bd96a", "#e0a325", "#4fa7f5", "#ff4a5e", "#22a352", "#f2e30c", "#e14fd0", "#1a85c8"];
export const OTHER_COLOR = "#6d7480";
export const OTHER_KEY = "__other";
export const GRID = "#33363d";
export const AXIS = "#96a2b0";

const numberFormat = new Intl.NumberFormat("en-US");
const compactFormat = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export const formatNumber = (value: number) => numberFormat.format(Math.round(value));
export const formatCompact = (value: number) => compactFormat.format(value);
export const formatPercent = (value: number) => `${value >= 10 || value === 0 ? value.toFixed(0) : value.toFixed(1)}%`;

const PLATFORM_NAMES: Record<string, string> = {
  paper: "Paper", folia: "Folia", purpur: "Purpur", spigot: "Spigot", bukkit: "Bukkit", fabric: "Fabric", quilt: "Quilt", neoforge: "NeoForge", forge: "Forge",
  velocity: "Velocity", bungeecord: "BungeeCord", datapack: "Datapack", vanilla: "Vanilla", unknown: "Unknown",
};
export const platformName = (key: string) => PLATFORM_NAMES[key] ?? key.replace(/^./, (c) => c.toUpperCase());

export const entries = (counts: Counts | undefined): [string, number][] => Object.entries(counts ?? {}).sort((a, b) => b[1] - a[1]);

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  return `${hours.toLocaleString("en-US", { maximumFractionDigits: hours < 100 ? 1 : 0 })} h`;
}

/** Newest Minecraft version first (26.3 before 1.21.11), "unknown" last */
export function compareVersionsDesc(a: string, b: string) {
  if (a === "unknown" || b === "unknown") return (a === "unknown" ? 1 : 0) - (b === "unknown" ? 1 : 0);
  const pa = a.split(/[.\-+]/);
  const pb = b.split(/[.\-+]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const [x, y] = [pa[i] ?? "0", pb[i] ?? "0"];
    const diff = /^\d+$/.test(x) && /^\d+$/.test(y) ? Number(y) - Number(x) : y.localeCompare(x);
    if (diff) return diff;
  }
  return 0;
}

const DAY = 86_400_000;
const shortDate = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function formatDay(value: string | number) {
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export interface Bucket {
  start: number;
  days: number;
  first: number;
}

/** Splits [from, from + length days) into day, ISO week or calendar month buckets, UTC */
export function buckets(from: string, length: number, interval: Interval): Bucket[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  const result: Bucket[] = [];
  for (let i = 0; i < length; i++) {
    const day = new Date(start + i * DAY);
    const opens = interval === "day" || i === 0 || (interval === "week" ? day.getUTCDay() === 1 : day.getUTCDate() === 1);
    if (opens) result.push({ start: day.getTime(), days: 1, first: i });
    else result[result.length - 1].days++;
  }
  return result;
}

export function aggregate(values: number[], list: Bucket[]) {
  return list.map((b) => {
    let sum = 0;
    for (let i = b.first; i < b.first + b.days; i++) sum += values[i] ?? 0;
    return sum;
  });
}

export function bucketLabel(bucket: Bucket) {
  if (bucket.days === 1) return shortDate(bucket.start);
  const end = bucket.start + (bucket.days - 1) * DAY;
  const sameMonth = new Date(bucket.start).getUTCMonth() === new Date(end).getUTCMonth();
  const range = sameMonth ? `${shortDate(bucket.start)}–${new Date(end).getUTCDate()}` : `${shortDate(bucket.start)} – ${shortDate(end)}`;
  return `${range} (${bucket.days} days)`;
}

/** Keeps the [limit] biggest series and folds the rest into "Other" */
export function topSeries(series: { key: string; name: string; values: number[] }[], limit = PALETTE.length): ChartSeries[] {
  const ranked = series.map((s) => ({ ...s, total: s.values.reduce((a, b) => a + b, 0) })).sort((a, b) => b.total - a.total);
  const top = ranked.slice(0, limit).map((s, i) => ({ ...s, color: PALETTE[i % PALETTE.length] }));
  const rest = ranked.slice(limit);
  if (rest.length === 0) return top;
  const values = rest[0].values.map((_, i) => rest.reduce((sum, s) => sum + (s.values[i] ?? 0), 0));
  return [...top, { key: OTHER_KEY, name: `Other (${rest.length})`, color: OTHER_COLOR, total: values.reduce((a, b) => a + b, 0), values }];
}

/** hover: green border on hover (small info boxes), highlight: permanently green (header, summary) */
export type CardVariant = "plain" | "hover" | "highlight";

export const cardClass = (variant: CardVariant = "plain") => `rounded-mr border shadow-[0_2px_8px_rgba(0,0,0,0.25)] transition-colors ${
  variant === "highlight" ? "border-mr-brand/70 bg-[#1b3a2a]" : `border-transparent bg-mr-raised ${variant === "hover" ? "hover:border-mr-brand/70 hover:bg-[#2f3137]" : ""}`
}`;

export function Card({ title, subtitle, actions, children, className = "", bodyClass = "p-5", variant = "plain" }: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
  variant?: CardVariant;
}) {
  return (
    <section className={`${cardClass(variant)} ${className}`}>
      {title || actions ? (
        <header className={`flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 ${variant === "highlight" ? "border-mr-brand/30" : "border-mr-divider"}`}>
          <div>
            {title ? <h2 className="text-lg font-bold text-mr-contrast">{title}</h2> : null}
            {subtitle ? <p className="text-sm text-mr-secondary">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Kpi({ label, value, sub, icon }: { label: string; value: string; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <article className={`${cardClass("hover")} p-5`}>
      <p className="flex items-center gap-2 text-sm font-semibold text-mr-secondary">{icon}{label}</p>
      <p className="mt-2 text-3xl font-bold text-mr-contrast">{value}</p>
      <p className="mt-1 text-xs text-mr-secondary">{sub ?? " "}</p>
    </article>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, small }: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  small?: boolean;
}) {
  return (
    <div className="flex gap-1 rounded-mr-sm border border-mr-divider bg-mr-bg/40 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`flex items-center gap-2 whitespace-nowrap rounded-[9px] border font-semibold transition ${small ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"} ${
              active ? "border-mr-brand/50 bg-mr-brand/15 text-mr-brand" : "border-transparent text-mr-text hover:text-mr-contrast"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Controls({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-mr-sm bg-mr-button px-3.5 py-2 text-sm font-semibold text-mr-contrast transition hover:brightness-110"
      >
        <SlidersIcon />Controls<ChevronIcon className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="absolute right-0 z-20 mt-2 flex w-72 flex-col gap-4 rounded-mr-sm border border-mr-divider bg-mr-raised p-4 shadow-2xl">{children}</div>
      ) : null}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-mr-secondary">{label}</span>
      {children}
    </label>
  );
}

export const selectClass = "h-9 rounded-[9px] border border-mr-divider bg-mr-button px-2.5 text-sm text-mr-contrast outline-none focus:border-mr-brand";

export function BarList({ entries, limit = 8, format = formatNumber, labelFor }: {
  entries: [string, number][];
  limit?: number;
  format?: (value: number) => string;
  labelFor?: (key: string) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);
  const max = entries.reduce((m, [, v]) => Math.max(m, v), 0);
  const shown = expanded ? entries : entries.slice(0, limit);
  if (entries.length === 0) return <p className="text-sm text-mr-secondary">No data yet</p>;
  if (entries.length === 2) return <SplitBar entries={entries} format={format} labelFor={labelFor} />;
  return (
    <div className="flex flex-col gap-2.5">
      {shown.map(([key, value], i) => {
        const share = total ? (value / total) * 100 : 0;
        const width = max ? (value / max) * 100 : 0;
        return (
          <div key={key} className="text-sm">
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <span className="truncate text-mr-contrast">{labelFor ? labelFor(key) : key}</span>
              <span className="shrink-0 text-mr-secondary"><b className="font-semibold text-mr-contrast">{format(value)}</b> · {formatPercent(share)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-mr-button">
              <div className="h-full rounded-full" style={{ width: `${Math.max(width, 0.5)}%`, background: PALETTE[i % PALETTE.length] }} />
            </div>
          </div>
        );
      })}
      {entries.length > limit ? (
        <button type="button" onClick={() => setExpanded(!expanded)} className="self-start text-xs font-semibold text-mr-brand hover:underline">
          {expanded ? "Show less" : `Show all ${entries.length}`}
        </button>
      ) : null}
    </div>
  );
}

/** Two states share one bar, left and right */
export function SplitBar({ entries, format = formatNumber, labelFor }: {
  entries: [string, number][];
  format?: (value: number) => string;
  labelFor?: (key: string) => string;
}) {
  const [[a, va], [b, vb]] = entries;
  const total = va + vb;
  const share = total ? (va / total) * 100 : 50;
  const label = (key: string) => (labelFor ? labelFor(key) : key);
  return (
    <div className="text-sm">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span className="truncate text-mr-contrast">{label(a)} <b className="font-semibold">{formatPercent(share)}</b></span>
        <span className="truncate text-right text-mr-contrast"><b className="font-semibold">{formatPercent(100 - share)}</b> {label(b)}</span>
      </div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-mr-button">
        {va ? <div className="h-full" style={{ width: `${share}%`, background: PALETTE[0] }} /> : null}
        {vb ? <div className="h-full flex-1" style={{ background: PALETTE[1] }} /> : null}
      </div>
      <div className="mt-1 flex justify-between text-xs text-mr-secondary"><span>{format(va)}</span><span>{format(vb)}</span></div>
    </div>
  );
}

export const modrinthButton = "rounded-full bg-mr-brand px-4 py-2 text-sm font-bold text-mr-bg transition hover:brightness-110";
export const curseforgeButton = "rounded-full bg-[#f16436] px-4 py-2 text-sm font-bold text-mr-bg transition hover:brightness-110";

/** Separates the stat groups of a page */
export const GroupDivider = () => <hr aria-hidden className="my-2 border-t border-mr-divider" />;

export function ErrorNote({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-mr-sm border border-mr-red/40 bg-mr-red/10 px-4 py-3 text-sm text-mr-red">{children}</p>;
}

export function Legend({ series, hidden, onToggle }: { series: ChartSeries[]; hidden: Set<string>; onToggle: (key: string) => void }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {series.map((s) => (
        <li key={s.key}>
          <button type="button" onClick={() => onToggle(s.key)} className={`flex items-center gap-2 transition ${hidden.has(s.key) ? "text-mr-secondary/50 line-through" : "text-mr-text hover:text-mr-contrast"}`}>
            <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: hidden.has(s.key) ? OTHER_COLOR : s.color }} />
            {s.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ChartTooltip({ label, rows, total }: { label: ReactNode; rows: { name: string; value: string; color: string }[]; total?: string }) {
  return (
    <div className="min-w-56 rounded-mr-sm border border-mr-divider bg-mr-raised/95 text-sm shadow-2xl backdrop-blur">
      <p className="border-b border-mr-divider px-4 py-2.5 font-semibold text-mr-contrast">{label}</p>
      <div className="flex flex-col gap-1.5 px-4 py-2.5">
        {total ? <p className="flex justify-between gap-6 text-mr-contrast"><span>Total</span><b>{total}</b></p> : null}
        {rows.map((r) => (
          <p key={r.name} className="flex items-center gap-2 text-mr-text">
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
            <span className="truncate">{r.name}</span>
            <b className="ml-auto pl-6 text-mr-contrast">{r.value}</b>
          </p>
        ))}
      </div>
    </div>
  );
}

const iconProps = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const LineIcon = () => <svg {...iconProps} aria-hidden><path d="M3 3v18h18" /><path d="m7 15 4-5 3 3 5-6" /></svg>;
export const AreaIcon = () => <svg {...iconProps} aria-hidden><path d="M3 3v18h18" /><path d="M7 17v-3l4-4 3 3 5-5v9z" /></svg>;
export const BarIcon = () => <svg {...iconProps} aria-hidden><path d="M3 3v18h18" /><rect x="7" y="11" width="3" height="6" /><rect x="12" y="7" width="3" height="10" /><rect x="17" y="13" width="3" height="4" /></svg>;
export const SlidersIcon = () => <svg {...iconProps} aria-hidden><circle cx="8" cy="7" r="2" /><path d="M10 7h10M4 7h2" /><circle cx="16" cy="17" r="2" /><path d="M4 17h10M18 17h2" /></svg>;
export const ChevronIcon = ({ className = "" }: { className?: string }) => <svg {...iconProps} className={className} aria-hidden><path d="m6 9 6 6 6-6" /></svg>;
export const DownloadIcon = () => <svg {...iconProps} width={16} height={16} aria-hidden><path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14" /></svg>;
export const ServerIcon = () => <svg {...iconProps} width={16} height={16} aria-hidden><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></svg>;
export const BoxIcon = () => <svg {...iconProps} width={16} height={16} aria-hidden><path d="m21 8-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8" /></svg>;
export const GlobeIcon = ({ size = 22 }: { size?: number }) => <svg {...iconProps} width={size} height={size} aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>;
