"use client";

import { useMemo, useState } from "react";
import { MCH_STATS_PATH, mchHistoryPath, summaryPaths } from "./api";
import ChallengeUsageChart from "./ChallengeUsageChart";
import { challengeName } from "./challenges";
import DownloadsChart, { versionName } from "./DownloadsChart";
import PageBackdrop from "./PageBackdrop";
import ProjectHeader from "./ProjectHeader";
import Summary, { downloadFacts, leaderSince, type Fact } from "./Summary";
import type { DownloadsResponse, MCHChallenge, MCHHistory, MCHStats, PlatformProject } from "./types";
import { BarList, BoxIcon, Card, DownloadIcon, ErrorNote, GroupDivider, Kpi, Segmented, ServerIcon, entries, formatDay, formatMinutes, formatNumber, formatPercent, platformName, selectClass } from "./ui";
import { useDownloads } from "./useDownloads";
import { useRemote } from "./useRemote";
import VersionUsageChart from "./VersionUsageChart";

// Fewer starts make the average run time meaningless
const MIN_STARTS = 10;

const share = (part: number, total: number) => formatPercent(total ? (part / total) * 100 : 0);
const split = (a: string, va: number, b: string, vb: number): [string, number][] => (va + vb ? [[a, va], [b, vb]] : []);

interface ChallengeRow {
  key: string;
  name: string;
  active: number;
  starts: number;
  minutes: number;
  keyedStarts: number;
  allTime: MCHChallenge["allTime"];
}

const toRow = (c: MCHChallenge): ChallengeRow => ({
  key: c.key,
  name: challengeName(c.key),
  active: c.keyed.active + c.free.active,
  starts: c.keyed.starts + c.free.starts,
  minutes: c.keyed.minutes + c.free.minutes,
  keyedStarts: c.keyed.starts,
  allTime: c.allTime,
});

const sumOf = (rows: ChallengeRow[], pick: (row: ChallengeRow) => number) => rows.reduce((sum, r) => sum + pick(r), 0);

export default function MChallengeDashboard({ slug, project, curseforge, initial }: {
  slug: string;
  project: PlatformProject | undefined;
  curseforge: PlatformProject | undefined;
  initial: { downloads: DownloadsResponse | null; history: MCHHistory | null; stats: MCHStats | null; year: DownloadsResponse | null; month: DownloadsResponse | null };
}) {
  const downloads = useDownloads({ project: slug, groupBy: "gameVersion" }, initial.downloads);
  const { data: stats, error: statsError } = useRemote<MCHStats>(MCH_STATS_PATH, MCH_STATS_PATH, initial.stats);
  const { data: history } = useRemote<MCHHistory>(mchHistoryPath(), mchHistoryPath(), initial.history);
  const paths = summaryPaths(slug);
  const { data: year } = useRemote<DownloadsResponse>(paths.year, paths.year, initial.year);
  const { data: month } = useRemote<DownloadsResponse>(paths.month, paths.month, initial.month);
  const rows = useMemo(() => (stats?.challenges ?? []).map(toRow), [stats]);
  const facts = useMemo(() => [...challengeFacts(stats, rows, history), ...downloadFacts(year, month).map((f) => (f.label === "Most popular platform" ? { ...f, label: "Most downloaded platform" } : f))], [stats, rows, history, year, month]);
  const data = downloads.data;
  const days = downloads.controls.days;
  const servers = stats?.servers;
  const starts = sumOf(rows, (r) => r.starts);
  const keyedStarts = sumOf(rows, (r) => r.keyedStarts);

  return (
    <>
      <PageBackdrop icon={project?.icon} />
      <ProjectHeader project={project} curseforge={curseforge} fallbackName="MChallenge" />

      {downloads.error && !data ? <ErrorNote>Modrinth analytics are currently unavailable.</ErrorNote> : null}
      {statsError && !stats ? <ErrorNote>Usage metrics are currently unavailable.</ErrorNote> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<DownloadIcon />} label="All-time downloads" value={project ? formatNumber(project.downloads) : "–"} sub="on Modrinth" />
        <Kpi icon={<DownloadIcon />} label={`Downloads, last ${days} days`} value={data ? formatNumber(data.total) : "–"} sub={data ? `≈ ${formatNumber(data.total / days)} per day` : undefined} />
        <Kpi icon={<ServerIcon />} label="Active servers" value={servers ? formatNumber(servers.total) : "–"} sub={servers ? `${formatNumber(servers.keyed)} with an MUtils account` : undefined} />
        <Kpi icon={<BoxIcon />} label={`Challenge starts, last ${stats?.usageDays ?? 30} days`} value={stats ? formatNumber(starts) : "–"} sub={stats ? `${formatMinutes(sumOf(rows, (r) => r.minutes))} running time` : undefined} />
      </div>

      <DownloadsChart data={data} loading={downloads.loading} controls={downloads.controls} subtitle="Per Minecraft version (newest one the downloaded file supports), top 8 shown" versionLabel={versionName} />

      <ChallengeUsageChart initial={initial.history} />

      <VersionUsageChart initial={initial.history} path={mchHistoryPath} subtitle="Active servers reporting metrics, per Minecraft version" />

      <GroupDivider />
      <Summary facts={facts} subtitle="Highlights from the usage metrics and Modrinth downloads" />
      <GroupDivider />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card variant="hover" title="Minecraft versions" subtitle="Servers, now"><BarList entries={entries(servers?.mcVersions)} labelFor={versionName} /></Card>
        <Card variant="hover" title="Server platforms"><BarList entries={entries(servers?.platforms)} labelFor={platformName} /></Card>
        <Card variant="hover" title="MChallenge versions"><BarList entries={entries(servers?.versions)} /></Card>
        <Card variant="hover" title="MUtils account" subtitle="Servers with a connected account">
          <BarList entries={servers ? split("Connected", servers.keyed, "Free", servers.total - servers.keyed) : []} />
        </Card>
        <Card variant="hover" title="Starts by account" subtitle={`Last ${stats?.usageDays ?? 30} days`}>
          <BarList entries={split("Connected", keyedStarts, "Free", starts - keyedStarts)} />
        </Card>
        <Card variant="hover" title="Addon challenges" subtitle={servers?.withAddons ? `${servers.addons.avg.toLocaleString("en-US", { maximumFractionDigits: 2 })} per server on average, up to ${formatNumber(servers.addons.max)}` : undefined}>
          <BarList entries={servers ? split("With addons", servers.withAddons, "Without", servers.total - servers.withAddons) : []} />
        </Card>
      </div>

      <GroupDivider />
      <Challenges rows={rows} stats={stats} />
    </>
  );
}

function challengeFacts(stats: MCHStats | null, rows: ChallengeRow[], history: MCHHistory | null): Fact[] {
  const facts: Fact[] = [];
  if (!stats) return facts;
  const { servers, usageDays } = stats;
  const top = (pick: (row: ChallengeRow) => number, from = rows) => {
    const best = [...from].sort((a, b) => pick(b) - pick(a))[0];
    return best && pick(best) > 0 ? best : null;
  };

  const started = top((r) => r.starts);
  if (started) facts.push({ label: "Most started challenge", value: started.name, detail: `${formatNumber(started.starts)} starts in the last ${usageDays} days, ${share(started.starts, sumOf(rows, (r) => r.starts))} of all starts` });
  const played = top((r) => r.minutes);
  if (played) facts.push({ label: "Most played challenge", value: played.name, detail: `${formatMinutes(played.minutes)} running time in the last ${usageDays} days` });
  const enabled = top((r) => r.active);
  if (enabled && servers.total) facts.push({ label: "Most enabled challenge", value: <>{enabled.name} · {share(enabled.active, servers.total)}</>, detail: `of servers (${formatNumber(enabled.active)}) have it enabled right now` });
  if (servers.total) facts.push({ label: "MUtils account", value: share(servers.keyed, servers.total), detail: `of servers (${formatNumber(servers.keyed)}) connected an account` });
  const longest = top((r) => r.minutes / r.starts, rows.filter((r) => r.starts >= MIN_STARTS));
  if (longest) facts.push({ label: "Longest runs", value: longest.name, detail: `${formatMinutes(longest.minutes / longest.starts)} per start on average` });

  const versions = entries(servers.mcVersions).filter(([v]) => v !== "unknown");
  if (versions.length > 0) {
    const [version, count] = versions[0];
    const streak = history?.days.length ? leaderSince(history.versions.map((v) => ({ key: v.version, values: v.installs })), version, 1) : null;
    facts.push({
      label: "Most used Minecraft version",
      value: <>{versionName(version)} · {share(count, servers.total)}</>,
      detail: ["of servers", streak === null ? null : streak === 0 ? "on top since the first snapshot" : `on top since ${formatDay(history!.days[streak])}`].filter(Boolean).join(", "),
    });
  }
  const [platform, count] = entries(servers.platforms)[0] ?? [];
  if (platform) facts.push({ label: "Most popular platform", value: <>{platformName(platform)} · {share(count, servers.total)}</>, detail: "of servers run on it" });
  if (servers.withAddons) facts.push({ label: "Addon challenges", value: share(servers.withAddons, servers.total), detail: `of servers (${formatNumber(servers.withAddons)}) add challenges from other plugins` });

  const since = rows.flatMap((r) => (r.allTime ? [r.allTime.since] : [])).sort()[0];
  if (since) facts.push({
    label: "All-time starts",
    value: formatNumber(sumOf(rows, (r) => r.allTime?.starts ?? 0)),
    detail: `and ${formatMinutes(sumOf(rows, (r) => r.allTime?.minutes ?? 0))} running time since ${formatDay(since)}`,
  });
  return facts;
}

type Sort = "starts" | "minutes" | "average" | "active" | "name";

function Challenges({ rows, stats }: { rows: ChallengeRow[]; stats: MCHStats | null }) {
  const [range, setRange] = useState<"recent" | "all">("recent");
  const [sort, setSort] = useState<Sort>("starts");
  const servers = stats?.servers.total ?? 0;
  const usageDays = stats?.usageDays ?? 30;
  const list = useMemo(() => rows
    .map((r) => {
      const { starts, minutes } = range === "all" ? { starts: r.allTime?.starts ?? 0, minutes: r.allTime?.minutes ?? 0 } : r;
      return { ...r, recentStarts: r.starts, starts, minutes, average: starts ? minutes / starts : 0 };
    })
    .sort((a, b) => (sort === "name" ? 0 : b[sort] - a[sort]) || a.name.localeCompare(b.name)), [rows, range, sort]);
  const maxStarts = list.reduce((max, r) => Math.max(max, r.starts), 0);

  return (
    <Card
      title="Challenges"
      subtitle={`Starts and running time ${range === "all" ? "since the first report" : `in the last ${usageDays} days`}, enabled servers are always current`}
      bodyClass="overflow-x-auto"
      actions={<>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={`${selectClass} w-40`}>
          <option value="starts">Most started</option>
          <option value="minutes">Most played</option>
          <option value="average">Longest runs</option>
          <option value="active">Most enabled</option>
          <option value="name">By name</option>
        </select>
        <Segmented options={[{ value: "recent", label: `${usageDays} days` }, { value: "all", label: "All time" }]} value={range} onChange={setRange} />
      </>}
    >
      {list.length === 0 ? <p className="p-5 text-sm text-mr-secondary">{stats ? "No challenges reported yet" : "Loading…"}</p> : (
        <table className="w-full min-w-[820px] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-mr-secondary">
            <tr className="border-b border-mr-divider">
              <th className="px-5 py-3 font-semibold">Challenge</th>
              <th className="w-1/4 px-5 py-3 font-semibold">Starts</th>
              <th className="px-5 py-3 text-right font-semibold">Running time</th>
              <th className="px-5 py-3 text-right font-semibold">Per start</th>
              <th className="px-5 py-3 text-right font-semibold">Enabled on</th>
              <th className="px-5 py-3 text-right font-semibold" title={`Share of starts in the last ${usageDays} days from servers with an MUtils account`}>Account ({usageDays}d)</th>
            </tr>
          </thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.key} title={r.key} className="border-b border-mr-divider/60 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-2.5 font-semibold text-mr-contrast">{r.name}</td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-mr-button"><div className="h-full rounded-full bg-mr-brand" style={{ width: `${maxStarts ? (r.starts / maxStarts) * 100 : 0}%` }} /></div>
                    <span className="w-16 text-right font-semibold text-mr-contrast">{formatNumber(r.starts)}</span>
                  </div>
                </td>
                <td className="px-5 py-2.5 text-right">{formatMinutes(r.minutes)}</td>
                <td className="px-5 py-2.5 text-right">{r.starts ? formatMinutes(r.average) : "–"}</td>
                <td className="px-5 py-2.5 text-right"><span className="text-mr-contrast">{formatNumber(r.active)}</span> <span className="text-mr-secondary">· {share(r.active, servers)}</span></td>
                <td className="px-5 py-2.5 text-right text-mr-secondary">{r.recentStarts ? share(r.keyedStarts, r.recentStarts) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
