"use client";

import { useMemo, useState } from "react";
import { HISTORY_DAYS, mchHistoryPath } from "./api";
import { challengeName } from "./challenges";
import TimeChart from "./TimeChart";
import type { MCHHistory } from "./types";
import { Controls, Field, Segmented, formatCompact, formatDay, formatMinutes, formatNumber, topSeries } from "./ui";
import { useRemote } from "./useRemote";
import { HISTORY_RANGES } from "./VersionUsageChart";

type Metric = "starts" | "minutes" | "active";

const METRICS: { value: Metric; label: string }[] = [
  { value: "starts", label: "Starts" },
  { value: "minutes", label: "Time" },
  { value: "active", label: "Enabled" },
];
const SUBTITLES: Record<Metric, string> = {
  starts: "Starts per challenge and day",
  minutes: "Running time per challenge and day",
  active: "Servers with the challenge enabled, per day",
};

export default function ChallengeUsageChart({ initial }: { initial: MCHHistory | null }) {
  const [days, setDays] = useState(HISTORY_DAYS);
  const [metric, setMetric] = useState<Metric>("starts");
  const { data, loading, error } = useRemote<MCHHistory>(mchHistoryPath(days), mchHistoryPath(), initial);

  const chart = useMemo(() => {
    if (!data) return { series: [], ticks: [], labels: [] };
    return {
      series: topSeries(data.challenges.map((c) => ({ key: c.key, name: challengeName(c.key), values: c[metric] })).filter((c) => c.values.some((v) => v > 0))),
      ticks: data.days.map((d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })),
      labels: data.days.map(formatDay),
    };
  }, [data, metric]);

  return (
    <TimeChart
      title="Challenge Usage"
      subtitle={error ? "Could not load the history" : SUBTITLES[metric]}
      series={chart.series}
      ticks={chart.ticks}
      labels={chart.labels}
      loading={loading}
      showTotal={metric !== "active"}
      formatValue={metric === "minutes" ? formatMinutes : formatNumber}
      formatAxis={metric === "minutes" ? (v) => (v < 60 ? `${Math.round(v)}m` : `${formatCompact(v / 60)}h`) : formatCompact}
      empty="No challenge usage yet, the first day shows up after the next daily update"
      controls={
        <Controls>
          <Field label="Time range">
            <Segmented small options={HISTORY_RANGES} value={days} onChange={setDays} />
          </Field>
          <Field label="Values">
            <Segmented small options={METRICS} value={metric} onChange={setMetric} />
          </Field>
        </Controls>
      }
    />
  );
}
