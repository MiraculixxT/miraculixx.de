"use client";

import { useState, type ReactNode } from "react";
import { versionName } from "./DownloadsChart";
import type { DownloadCount, DownloadsResponse } from "./types";
import { Card, formatDay, formatNumber, formatPercent, platformName } from "./ui";

export interface Fact {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
}

const DAY = 86_400_000;

/** Facts table, the first [shown] rows are visible, the rest sits behind "Read more" */
export default function Summary({ facts, title = "Summary", subtitle, shown = 5 }: { facts: Fact[]; title?: string; subtitle?: string; shown?: number }) {
  const [expanded, setExpanded] = useState(false);
  const rows = expanded ? facts : facts.slice(0, shown);
  return (
    <Card title={title} subtitle={subtitle} bodyClass="overflow-x-auto" variant="highlight">
      {facts.length === 0 ? <p className="px-5 py-6 text-sm text-mr-secondary">Not enough data yet</p> : (
        <table className="w-full text-sm">
          <tbody>
            {rows.map((f) => (
              <tr key={f.label} className="border-b border-mr-brand/15 last:border-0">
                <th scope="row" className="w-1/4 px-5 py-3 text-left font-semibold text-mr-secondary">{f.label}</th>
                <td className="whitespace-nowrap px-5 py-3 text-base font-bold text-mr-contrast">{f.value}</td>
                <td className="w-1/2 px-5 py-3 text-mr-text">{f.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {facts.length > shown ? (
        <button type="button" onClick={() => setExpanded(!expanded)} className="w-full border-t border-mr-brand/30 px-5 py-3 text-left text-xs font-semibold text-mr-brand hover:underline">
          {expanded ? "Show less" : `Read more (${facts.length - shown} more)`}
        </button>
      ) : null}
    </Card>
  );
}

const sum = (values: number[], from = 0, to = values.length) => {
  let total = 0;
  for (let i = Math.max(from, 0); i < to; i++) total += values[i] ?? 0;
  return total;
};

/**
 * First index of the streak, up to the last point, in which [key] leads every other series (rolling [window] point sums).
 * 0 = it led the whole range, null = it does not lead at the end.
 */
export function leaderSince(series: { key: string; values: number[] }[], key: string, window = 7): number | null {
  const length = series[0]?.values.length ?? 0;
  for (let i = length - 1; i >= 0; i--) {
    let leader: string | null = null;
    let best = 0;
    for (const s of series) {
      const value = sum(s.values, i - window + 1, i + 1);
      if (value > best) [leader, best] = [s.key, value];
    }
    if (leader !== key) return i === length - 1 ? null : i + 1;
  }
  return 0;
}

export function topShare(counts: DownloadCount[]) {
  const total = counts.reduce((a, c) => a + c.downloads, 0);
  const top = counts.filter((c) => c.key !== "unknown")[0];
  return top && total ? { key: top.key, share: (top.downloads / total) * 100, total } : null;
}

const since = (index: number | null, date: (index: number) => string, range: string) =>
  index === null ? null : index === 0 ? `on top for the whole ${range}` : `on top since ${date(index)}`;

/** Default facts from the Modrinth analytics: top Minecraft version, top platform and the download trend */
export function downloadFacts(year: DownloadsResponse | null, month: DownloadsResponse | null): Fact[] {
  const facts: Fact[] = [];
  const version = month ? topShare(month.gameVersions) : null;
  if (version) {
    const start = year ? Date.parse(`${year.from}T00:00:00Z`) : 0;
    const streak = year ? leaderSince(year.series.filter((s) => s.key !== "unknown").map((s) => ({ key: s.key, values: s.points })), version.key) : null;
    facts.push({
      label: "Most downloaded Minecraft version",
      value: <>{versionName(version.key)} · {formatPercent(version.share)}</>,
      detail: ["of downloads in the last 30 days", since(streak, (i) => formatDay(start + i * DAY), "last year")].filter(Boolean).join(", "),
    });
  }
  const platform = month ? topShare(month.platforms ?? []) : null;
  if (platform) {
    const second = month!.platforms.filter((p) => p.key !== platform.key && p.key !== "unknown")[0];
    facts.push({
      label: "Most popular platform",
      value: <>{platformName(platform.key)} · {formatPercent(platform.share)}</>,
      detail: `of downloads in the last 30 days${second ? `, followed by ${platformName(second.key)} (${formatPercent((second.downloads / platform.total) * 100)})` : ""}`,
    });
  }
  if (year && year.series.length > 0) {
    const daily = year.series[0].points.map((_, i) => year.series.reduce((a, s) => a + (s.points[i] ?? 0), 0));
    const end = daily.length - 1; // Today is still partial
    const recent = sum(daily, end - 30, end);
    const before = sum(daily, end - 60, end - 30);
    if (before > 0) {
      const change = ((recent - before) / before) * 100;
      facts.push({
        label: "Download trend",
        value: <span className={change >= 0 ? "text-mr-brand" : "text-mr-red"}>{change >= 0 ? "+" : "−"}{formatPercent(Math.abs(change))}</span>,
        detail: `last 30 full days (${formatNumber(recent)}) vs the 30 before (${formatNumber(before)})`,
      });
    }
  }
  return facts;
}
