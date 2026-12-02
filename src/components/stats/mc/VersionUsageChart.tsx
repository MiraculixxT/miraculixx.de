"use client";

import { useMemo, useState } from "react";
import { HISTORY_DAYS, historyPath } from "./api";
import { versionName } from "./DownloadsChart";
import TimeChart from "./TimeChart";
import type { HistoryResponse } from "./types";
import { Controls, Field, Segmented, formatDay, formatNumber, formatPercent, topSeries } from "./ui";
import { useRemote } from "./useRemote";

export const HISTORY_RANGES = [
  { value: 30, label: "30d" },
  { value: 90, label: "90d" },
  { value: 365, label: "1y" },
  { value: 3650, label: "All" },
];

/** Active installs per Minecraft version over time, from the daily metrics snapshot */
export default function VersionUsageChart({ initial, title = "Minecraft Version Usage", subtitle = "Active installs reporting metrics, per Minecraft version", path = historyPath }: {
  initial: HistoryResponse | null;
  title?: string;
  subtitle?: string;
  path?: (days?: number) => string;
}) {
  const [days, setDays] = useState(HISTORY_DAYS);
  const [share, setShare] = useState(false);
  const { data, loading, error } = useRemote<HistoryResponse>(path(days), path(), initial);

  const chart = useMemo(() => {
    if (!data) return { series: [], ticks: [], labels: [] };
    const series = topSeries(data.versions.map((v) => ({ key: v.version, name: versionName(v.version), values: v.installs })));
    const totals = data.days.map((_, i) => series.reduce((sum, s) => sum + s.values[i], 0));
    return {
      series: share ? series.map((s) => ({ ...s, values: s.values.map((v, i) => (totals[i] ? (v / totals[i]) * 100 : 0)) })) : series,
      ticks: data.days.map((d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })),
      labels: data.days.map(formatDay),
    };
  }, [data, share]);

  return (
    <TimeChart
      title={title}
      subtitle={error ? "Could not load the history" : subtitle}
      series={chart.series}
      ticks={chart.ticks}
      labels={chart.labels}
      loading={loading}
      defaultKind="area"
      showTotal={!share}
      domainMax={share ? 100 : undefined}
      formatValue={share ? formatPercent : formatNumber}
      formatAxis={share ? (v) => `${v}%` : undefined}
      empty="No snapshots yet, the first one is taken after the next daily update"
      controls={
        <Controls>
          <Field label="Time range">
            <Segmented small options={HISTORY_RANGES} value={days} onChange={setDays} />
          </Field>
          <Field label="Values">
            <Segmented small options={[{ value: 0, label: "Installs" }, { value: 1, label: "Share" }]} value={share ? 1 : 0} onChange={(v) => setShare(v === 1)} />
          </Field>
        </Controls>
      }
    />
  );
}
