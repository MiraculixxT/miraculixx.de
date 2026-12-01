"use client";

import { useMemo } from "react";
import TimeChart from "./TimeChart";
import type { DownloadsResponse, Interval } from "./types";
import { Controls, Field, Segmented, aggregate, bucketLabel, buckets, compareVersionsDesc, selectClass, topSeries } from "./ui";

export const RANGES = [
  { value: 7, label: "7d" },
  { value: 30, label: "30d" },
  { value: 90, label: "90d" },
  { value: 365, label: "1y" },
];
const INTERVALS: { value: Interval; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export interface DownloadsControls {
  days: number;
  interval: Interval;
  gameVersion: string;
  setDays: (days: number) => void;
  setInterval: (interval: Interval) => void;
  setGameVersion: (version: string) => void;
}

export default function DownloadsChart({ title = "Downloads Over Time", subtitle, data, loading, controls, versionLabel = (v: string) => v }: {
  title?: string;
  subtitle?: string;
  data: DownloadsResponse | null;
  loading: boolean;
  controls: DownloadsControls;
  versionLabel?: (version: string) => string;
}) {
  const chart = useMemo(() => {
    if (!data || data.series.length === 0) return { series: [], ticks: [], labels: [] };
    const list = buckets(data.from, data.series[0].points.length, controls.interval);
    return {
      series: topSeries(data.series.map((s) => ({ key: s.key, name: versionLabel(s.name), values: aggregate(s.points, list) }))),
      ticks: list.map((b) => new Date(b.start).toLocaleDateString("en-US", { month: "short", day: controls.interval === "month" ? undefined : "numeric", timeZone: "UTC" })),
      labels: list.map(bucketLabel),
    };
  }, [data, controls.interval, versionLabel]);

  return (
    <TimeChart
      title={title}
      subtitle={subtitle ?? (chart.series.length > 8 ? "Showing the top 8, the rest is grouped as Other" : undefined)}
      series={chart.series}
      ticks={chart.ticks}
      labels={chart.labels}
      loading={loading}
      controls={
        <Controls>
          <Field label="Time range">
            <Segmented small options={RANGES} value={controls.days} onChange={controls.setDays} />
          </Field>
          <Field label="Interval">
            <Segmented small options={INTERVALS} value={controls.interval} onChange={controls.setInterval} />
          </Field>
          <Field label="Minecraft version">
            <select className={`${selectClass} w-full`} value={controls.gameVersion} onChange={(e) => controls.setGameVersion(e.target.value)}>
              <option value="">All versions</option>
              {(data?.gameVersions ?? []).map((v) => v.key).filter((v) => v !== "unknown").sort(compareVersionsDesc).map((v) => <option key={v} value={v}>{versionLabel(v)}</option>)}
              {controls.gameVersion && !data?.gameVersions.some((v) => v.key === controls.gameVersion) ? <option value={controls.gameVersion}>{controls.gameVersion}</option> : null}
            </select>
          </Field>
        </Controls>
      }
    />
  );
}

export const versionName = (v: string) => (v === "unknown" ? "Unknown" : v);
