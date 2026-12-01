"use client";

import Link from "next/link";
import DownloadsChart, { versionName } from "./DownloadsChart";
import { projectHref } from "./projects";
import PageBackdrop from "./PageBackdrop";
import Summary, { downloadFacts } from "./Summary";
import type { DownloadsResponse, HistoryResponse, MinecraftProjects, VMStats } from "./types";
import { BarList, BoxIcon, Card, DownloadIcon, curseforgeButton, modrinthButton, ErrorNote, GroupDivider, Kpi, PALETTE, ServerIcon, formatCompact, formatNumber, formatPercent } from "./ui";
import { useDownloads } from "./useDownloads";
import { useRemote } from "./useRemote";
import { VM_STATS_PATH, summaryPaths } from "./api";
import VersionUsageChart from "./VersionUsageChart";

export default function GlobalDashboard({ initial }: {
  initial: { downloads: DownloadsResponse | null; history: HistoryResponse | null; stats: VMStats | null; projects: MinecraftProjects | null; year: DownloadsResponse | null; month: DownloadsResponse | null };
}) {
  const paths = summaryPaths();
  const { data: year } = useRemote<DownloadsResponse>(paths.year, paths.year, initial.year);
  const { data: month } = useRemote<DownloadsResponse>(paths.month, paths.month, initial.month);
  const downloads = useDownloads({ groupBy: "project" }, initial.downloads);
  const { data: stats } = useRemote<VMStats>(VM_STATS_PATH, VM_STATS_PATH, initial.stats);
  const data = downloads.data;
  const modrinth = initial.projects?.modrinth;
  const installs = stats ? stats.servers.total + stats.clients.total : null;
  const days = downloads.controls.days;

  return (
    <>
      <PageBackdrop image="/img/iot/bg4.webp" />
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-mr-contrast">Global stats</h1>
          <p className="mt-1 text-mr-secondary">All Minecraft projects combined{data ? <> · updated {new Date(data.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</> : null}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {modrinth ? <a href={modrinth.url} target="_blank" rel="noreferrer" className={modrinthButton}>Modrinth profile</a> : null}
          {initial.projects?.curseforge ? <a href={initial.projects.curseforge.url} target="_blank" rel="noreferrer" className={curseforgeButton}>CurseForge profile</a> : null}
        </div>
      </header>

      {downloads.error && !data ? <ErrorNote>Modrinth analytics are currently unavailable.</ErrorNote> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<DownloadIcon />} label="All-time downloads" value={modrinth ? formatNumber(modrinth.downloads) : "–"} sub={initial.projects?.curseforge ? `+${formatCompact(initial.projects.curseforge.downloads)} on CurseForge` : "on Modrinth"} />
        <Kpi icon={<DownloadIcon />} label={`Downloads, last ${days} days`} value={data ? formatNumber(data.total) : "–"} sub={data ? `≈ ${formatNumber(data.total / days)} per day` : undefined} />
        <Kpi icon={<ServerIcon />} label="Active installs" value={installs !== null ? formatNumber(installs) : "–"} sub={stats ? `${formatNumber(stats.servers.total)} servers · ${formatNumber(stats.clients.total)} clients` : undefined} />
        <Kpi icon={<BoxIcon />} label="Projects" value={modrinth ? String(modrinth.projectCount) : "–"} sub={data ? `${data.series.length} downloaded in range` : undefined} />
      </div>

      <DownloadsChart data={data} loading={downloads.loading} controls={downloads.controls} />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <VersionUsageChart initial={initial.history} />
        </div>
        <Card variant="hover" title="Downloads by Minecraft Version" subtitle={`Last ${days} days, newest version each file supports`}>
          <BarList entries={(data?.gameVersions ?? []).map((v) => [v.key, v.downloads])} limit={10} labelFor={versionName} />
        </Card>
      </div>

      <GroupDivider />
      <Summary facts={downloadFacts(year, month)} subtitle="All projects combined, from the Modrinth downloads" />
      <GroupDivider />

      <ProjectTable data={data} projects={initial.projects} days={days} />
    </>
  );
}

function ProjectTable({ data, projects, days }: { data: DownloadsResponse | null; projects: MinecraftProjects | null; days: number }) {
  const all = projects?.modrinth?.projects ?? [];
  const ranged = new Map((data?.series ?? []).map((s, i) => [s.key, { total: s.total, rank: i }]));
  const rows = [
    ...all.map((p) => ({ id: p.id, slug: p.slug, name: p.name, icon: p.icon, allTime: p.downloads, range: ranged.get(p.id) })),
    ...(data?.series ?? []).filter((s) => !all.some((p) => p.id === s.key)).map((s) => ({ id: s.key, slug: s.slug ?? s.key, name: s.name, icon: s.icon ?? null, allTime: null, range: ranged.get(s.key) })),
  ].sort((a, b) => (b.range?.total ?? 0) - (a.range?.total ?? 0) || (b.allTime ?? 0) - (a.allTime ?? 0));
  const total = data?.total ?? 0;

  return (
    <Card title="Projects" subtitle={`Downloads in the last ${days} days, the chart shows the top 8`} bodyClass="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="text-left text-xs uppercase tracking-wide text-mr-secondary">
          <tr className="border-b border-mr-divider">
            <th className="px-5 py-3 font-semibold">Project</th>
            <th className="px-5 py-3 text-right font-semibold">Downloads ({days}d)</th>
            <th className="w-1/4 px-5 py-3 font-semibold">Share</th>
            <th className="px-5 py-3 text-right font-semibold">All-time</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const share = total && row.range ? (row.range.total / total) * 100 : 0;
            const color = row.range && row.range.rank < PALETTE.length ? PALETTE[row.range.rank] : undefined;
            const name = (
              <span className="flex items-center gap-3">
                {row.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.icon} alt="" width={32} height={32} className="h-8 w-8 rounded-[8px] bg-mr-button object-cover" loading="lazy" />
                ) : <span className="h-8 w-8 rounded-[8px] bg-mr-button" />}
                <span className="font-semibold text-mr-contrast">{row.name}</span>
                {color ? <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: color }} /> : null}
              </span>
            );
            return (
              <tr key={row.id} className="border-b border-mr-divider/60 last:border-0 hover:bg-white/[0.02]">
                <td className="px-5 py-2.5">
                  <Link href={projectHref(row.slug)} className="hover:underline">{name}</Link>
                </td>
                <td className="px-5 py-2.5 text-right font-semibold text-mr-contrast">{formatNumber(row.range?.total ?? 0)}</td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-mr-button"><div className="h-full rounded-full bg-mr-brand" style={{ width: `${share}%` }} /></div>
                    <span className="w-12 text-right text-xs text-mr-secondary">{formatPercent(share)}</span>
                  </div>
                </td>
                <td className="px-5 py-2.5 text-right text-mr-secondary">{row.allTime !== null ? formatNumber(row.allTime) : "–"}</td>
              </tr>
            );
          })}
          {rows.length === 0 ? <tr><td colSpan={4} className="px-5 py-6 text-center text-mr-secondary">No projects found</td></tr> : null}
        </tbody>
      </table>
    </Card>
  );
}
