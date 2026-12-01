"use client";

import { useMemo, useState } from "react";
import { VM_STATS_PATH, historyPath, summaryPaths, type Releases } from "./api";
import DownloadsChart, { versionName } from "./DownloadsChart";
import PageBackdrop from "./PageBackdrop";
import ProjectHeader from "./ProjectHeader";
import Summary, { downloadFacts, leaderSince, type Fact } from "./Summary";
import type { Counts, DownloadsResponse, HistoryResponse, PlatformProject, Range, VMBuild, VMStats } from "./types";
import { BarList, Card, DownloadIcon, ErrorNote, GroupDivider, Kpi, Segmented, ServerIcon, BoxIcon, formatDay, formatNumber, formatPercent, platformName, selectClass } from "./ui";
import { useDownloads } from "./useDownloads";
import { useRemote } from "./useRemote";
import VersionUsageChart from "./VersionUsageChart";

const entries = (counts: Counts | undefined): [string, number][] => Object.entries(counts ?? {}).sort((a, b) => b[1] - a[1]);

function merge(...maps: (Counts | undefined)[]) {
  const result: Counts = {};
  for (const map of maps) for (const [key, value] of Object.entries(map ?? {})) result[key] = (result[key] ?? 0) + value;
  return result;
}

export default function VeinminerDashboard({ scope, project, curseforge, allTime, initial }: {
  /** Comma separated projects whose downloads are combined */
  scope: string;
  project: PlatformProject | undefined;
  curseforge: PlatformProject | undefined;
  allTime: number | null;
  initial: { downloads: DownloadsResponse | null; history: HistoryResponse | null; stats: VMStats | null; year: DownloadsResponse | null; month: DownloadsResponse | null; releases: Releases | null };
}) {
  const downloads = useDownloads({ project: scope, groupBy: "gameVersion" }, initial.downloads);
  const { data: stats, error: statsError } = useRemote<VMStats>(VM_STATS_PATH, VM_STATS_PATH, initial.stats);
  const paths = summaryPaths(scope);
  const { data: year } = useRemote<DownloadsResponse>(paths.year, paths.year, initial.year);
  const { data: month } = useRemote<DownloadsResponse>(paths.month, paths.month, initial.month);
  const { data: history } = useRemote<HistoryResponse>(historyPath(), historyPath(), initial.history);
  const facts = useMemo(() => veinminerFacts(stats, history, initial.releases, year, month), [stats, history, initial.releases, year, month]);
  const data = downloads.data;
  const days = downloads.controls.days;
  const servers = stats?.servers;
  const clients = stats?.clients;

  return (
    <>
      <PageBackdrop icon={project?.icon} />
      <ProjectHeader project={project} curseforge={curseforge} fallbackName={"VeinMiner"} />

      {downloads.error && !data ? <ErrorNote>Modrinth analytics are currently unavailable.</ErrorNote> : null}
      {statsError && !stats ? <ErrorNote>Usage metrics are currently unavailable.</ErrorNote> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<DownloadIcon />} label="All-time downloads" value={allTime !== null ? formatNumber(allTime) : "–"} sub="on Modrinth, base mod and both addons" />
        <Kpi icon={<DownloadIcon />} label={`Downloads, last ${days} days`} value={data ? formatNumber(data.total) : "–"} sub={data ? `≈ ${formatNumber(data.total / days)} per day` : undefined} />
        <Kpi icon={<ServerIcon />} label="Active servers" value={servers ? formatNumber(servers.total) : "–"} sub={servers ? `${formatNumber(servers.integrated)} singleplayer worlds` : undefined} />
        <Kpi icon={<BoxIcon />} label="Active clients" value={clients ? formatNumber(clients.total) : "–"} sub="with the client addon" />
      </div>

      <DownloadsChart data={data} loading={downloads.loading} controls={downloads.controls} subtitle="Base + addons combined, per Minecraft version" versionLabel={versionName} />

      <VersionUsageChart initial={initial.history} subtitle="Active servers and clients reporting metrics, per Minecraft version" />

      <GroupDivider />
      <Summary facts={facts} subtitle="Highlights from the usage metrics and Modrinth downloads" />
      <GroupDivider />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card variant="hover" title="Minecraft versions" subtitle="Servers and clients, now"><BarList entries={entries(merge(servers?.mcVersions, clients?.mcVersions))} labelFor={versionName} /></Card>
        <Card variant="hover" title="Server platforms"><BarList entries={entries(servers?.platforms)} labelFor={platformName} /></Card>
        <Card variant="hover" title="Server type">
          <BarList entries={servers ? ([["Dedicated server", servers.total - servers.integrated], ["Singleplayer world", servers.integrated]] as [string, number][]).sort((a, b) => b[1] - a[1]) : []} />
        </Card>
        <Card variant="hover" title="VeinMiner versions" subtitle="Servers"><BarList entries={entries(servers?.versions)} /></Card>
        <Card variant="hover" title="Enchantment addon" subtitle={servers && servers.total ? `${formatPercent((Object.values(servers.enchantVersions).reduce((a, b) => a + b, 0) / servers.total) * 100)} of servers` : undefined}>
          <BarList entries={entries(servers?.enchantVersions)} />
        </Card>
        <Card variant="hover" title="Client addon" subtitle="Platforms and versions">
          <div className="flex flex-col gap-5">
            <BarList entries={entries(clients?.platforms)} labelFor={platformName} limit={4} />
            <BarList entries={entries(clients?.versions)} limit={4} />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <RangeCard label="Block groups per server" range={servers?.groups} />
        <RangeCard label="Client patterns" range={clients?.patterns} />
        <RangeCard label="Whitelist patterns" range={clients?.whitelistPatterns} />
      </div>

      <GroupDivider />
      <Settings stats={stats} />
    </>
  );
}

/** Share of servers behind the newest release for their platform and Minecraft version, builds Modrinth does not know are skipped */
function outdated(builds: VMBuild[], releases: Releases) {
  const rank = new Map<string, number>();
  releases.order.forEach((v, i) => rank.has(v) || rank.set(v, i));
  let counted = 0;
  let behind = 0;
  for (const b of builds) {
    const latest = rank.get(releases.latest[`${b.platform}|${b.mcVersion}`] ?? "");
    const own = rank.get(b.version);
    if (latest === undefined || own === undefined) continue;
    counted += b.installs;
    if (own > latest) behind += b.installs;
  }
  return counted ? { share: (behind / counted) * 100, behind, counted } : null;
}

function veinminerFacts(stats: VMStats | null, history: HistoryResponse | null, releases: Releases | null, year: DownloadsResponse | null, month: DownloadsResponse | null): Fact[] {
  const facts: Fact[] = [];
  const servers = stats?.servers;
  const clients = stats?.clients;
  const share = (part: number, total: number) => formatPercent(total ? (part / total) * 100 : 0);
  if (servers && servers.total) {
    if (servers.defaultConfig !== undefined) facts.push({
      label: "Keep the default config",
      value: share(servers.defaultConfig, servers.total),
      detail: `of servers (${formatNumber(servers.defaultConfig)}) never change a single setting from its default`,
    });
    const behind = releases ? outdated(servers.builds ?? [], releases) : null;
    if (behind) facts.push({
      label: "Skip updates",
      value: formatPercent(behind.share),
      detail: `of servers (${formatNumber(behind.behind)}) refuse to update VeinMiner .-.`,
    });
  }
  if (stats) {
    const versions = entries(merge(servers?.mcVersions, clients?.mcVersions)).filter(([v]) => v !== "unknown");
    const total = versions.reduce((a, [, n]) => a + n, 0);
    if (versions.length > 0) {
      const [top, count] = versions[0];
      const streak = history ? leaderSince(history.versions.map((v) => ({ key: v.version, values: v.installs })), top, 1) : null;
      facts.push({
        label: "Most used Minecraft version",
        value: <>{versionName(top)} · {share(count, total)}</>,
        detail: ["of servers and clients", streak === null ? null : streak === 0 ? "on top since the first snapshot" : `on top since ${formatDay(history!.days[streak])}`].filter(Boolean).join(", "),
      });
    }
  }
  if (servers && servers.total) {
    const [platform, count] = entries(servers.platforms)[0] ?? [];
    if (platform) facts.push({ label: "Most popular platform", value: <>{platformName(platform)} · {share(count, servers.total)}</>, detail: "of servers run on it" });
    facts.push({ label: "Singleplayer worlds", value: share(servers.integrated, servers.total), detail: `of servers (${formatNumber(servers.integrated)}) are singleplayer or LAN worlds, not dedicated servers` });

    const enchant = Object.values(servers.enchantVersions).reduce((a, b) => a + b, 0);
    facts.push({ label: "Enchantment addon", value: share(enchant, servers.total), detail: `of servers (${formatNumber(enchant)}) also run the enchantment addon` });
    const changed = Object.entries(servers.settings).map(([key, counts]) => {
      const fallback = defaultOf(servers.settingDefaults, key, counts);
      const others = entries(counts).filter(([v]) => v !== "null" && v !== fallback);
      const reports = Object.values(counts).reduce((a, b) => a + b, 0);
      return { key, share: reports ? (others.reduce((a, [, n]) => a + n, 0) / reports) * 100 : 0, to: others[0]?.[0] };
    }).sort((a, b) => b.share - a.share)[0];
    if (changed && changed.share > 0) facts.push({
      label: "Most changed setting",
      value: settingName(changed.key),
      detail: `${formatPercent(changed.share)} of servers change it${changed.to ? `, most often to ${valueLabel(changed.to)}` : ""}`,
    });
    facts.push({ label: "Block groups", value: servers.groups.avg.toLocaleString("en-US", { maximumFractionDigits: 2 }), detail: `per server on average, up to ${formatNumber(servers.groups.max)}` });
  }
  if (clients && servers) facts.push({ label: "Client addon", value: share(clients.total, clients.total + servers.total), detail: `of all installs (${formatNumber(clients.total)}) are clients with the client addon` });
  return [...facts, ...downloadFacts(year, month).map((f) => (f.label === "Most popular platform" ? { ...f, label: "Most downloaded platform" } : f))];
}

function RangeCard({ label, range }: { label: string; range?: Range }) {
  return <Kpi label={label} value={range ? range.avg.toLocaleString("en-US", { maximumFractionDigits: 1 }) : "–"} sub={range ? `average · min ${formatNumber(range.min)} · max ${formatNumber(range.max)}` : undefined} />;
}

const words = (part: string) => part.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());
const settingName = (key: string) => key.split(".").map(words).join(" › ");

/** Backend default if known, else the most common value */
const defaultOf = (defaults: Record<string, string> | undefined, key: string, counts: Counts) => defaults?.[key] ?? entries(counts).find(([v]) => v !== "null")?.[0];

function valueLabel(value: string) {
  if (value === "null") return "Not set";
  if (value === "true" || value === "on") return "On";
  if (value === "false" || value === "off") return "Off";
  return value;
}

const OVERRIDES = "client.overrides.";

interface SettingRow {
  key: string;
  name: string;
  reports: number;
  top: string;
  isDefault: boolean;
  topShare: number;
  kept: number;
}

function settingRows(settings: Record<string, Counts>, defaults: Record<string, string> | undefined, servers: VMStats["servers"] | undefined): SettingRow[] {
  const rows: SettingRow[] = [];
  const overrides = Object.entries(settings).filter(([key]) => key.startsWith(OVERRIDES));
  for (const [key, counts] of Object.entries(settings)) {
    if (key.startsWith(OVERRIDES)) continue;
    const reports = Object.values(counts).reduce((a, b) => a + b, 0);
    const fallback = defaultOf(defaults, key, counts);
    const kept = (counts["null"] ?? 0) + (fallback && fallback !== "null" ? counts[fallback] ?? 0 : 0);
    const [top, topCount] = entries(counts)[0];
    rows.push({ key, name: settingName(key), reports, top, isDefault: top === "null" || top === fallback, topShare: reports ? (topCount / reports) * 100 : 0, kept: reports ? (kept / reports) * 100 : 100 });
  }
  if (overrides.length > 0) {
    // Exact from the backend, otherwise a lower bound: every changed override on a different server
    const changed = overrides.reduce((sum, [, counts]) => {
      const reports = Object.values(counts).reduce((a, b) => a + b, 0);
      return sum + (reports ? 1 - (counts["null"] ?? 0) / reports : 0);
    }, 0);
    const kept = servers?.overridesDefault !== undefined && servers.total ? (servers.overridesDefault / servers.total) * 100 : Math.max(0, 100 - changed * 100);
    rows.push({ key: "client.overrides", name: `Client › Overrides (${overrides.length} settings)`, reports: servers?.total ?? 0, top: "null", isDefault: true, topShare: kept, kept });
  }
  return rows;
}

function Settings({ stats }: { stats: VMStats | null }) {
  const [scope, setScope] = useState<"base" | "client" | "enchant">("base");
  const [sort, setSort] = useState<"name" | "changed">("name");
  const settings = scope === "enchant" ? stats?.servers.enchantSettings : stats?.servers.settings;
  const defaults = scope === "enchant" ? stats?.servers.enchantDefaults : stats?.servers.settingDefaults;
  const rows = useMemo(() => {
    return settingRows(settings ?? {}, defaults, stats?.servers)
      .filter((r) => scope === "enchant" || r.key.startsWith("client.") === (scope === "client"))
      .map((r) => (scope === "client" ? { ...r, name: r.name.replace(/^Client › /, "") } : r))
      .sort(sort === "changed" ? (a, b) => a.kept - b.kept : (a, b) => a.key.localeCompare(b.key));
  }, [settings, defaults, stats, scope, sort]);

  return (
    <Card
      title="Settings"
      subtitle="Most common value per setting and how many servers keep the default"
      bodyClass="p-0"
      actions={<>
        <select value={sort} onChange={(e) => setSort(e.target.value as "name" | "changed")} className={`${selectClass} w-40`}>
          <option value="name">By name</option>
          <option value="changed">Most changed first</option>
        </select>
        <Segmented options={[{ value: "base", label: "VeinMiner" }, { value: "client", label: "Client" }, { value: "enchant", label: "Enchantment" }]} value={scope} onChange={setScope} />
      </>}
    >
      {rows.length === 0 ? <p className="p-5 text-sm text-mr-secondary">{stats ? "No settings reported" : "Loading…"}</p> : (
          <ul className="grid xl:grid-cols-2 xl:gap-x-8 xl:px-5">
            {rows.map((r) => (
              <li key={r.key} className="flex items-center gap-4 border-b border-mr-divider/60 px-5 py-2 text-sm xl:px-0" title={`${r.key} · ${formatNumber(r.reports)} reports`}>
                <span className="min-w-0 flex-1 truncate font-semibold text-mr-contrast">{r.name}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.isDefault ? "bg-mr-button text-mr-text" : "bg-mr-orange/15 text-mr-orange"}`}>{valueLabel(r.top)}</span>
                  <span className="w-11 text-right text-mr-secondary">{formatPercent(r.topShare)}</span>
                </span>
                <span className="flex w-36 shrink-0 items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-mr-orange/40"><span className="block h-full rounded-full bg-mr-brand" style={{ width: `${r.kept}%` }} /></span>
                  <span className="w-20 text-right text-xs text-mr-secondary"><b className="text-mr-contrast">{formatPercent(r.kept)}</b> default</span>
                </span>
              </li>
            ))}
          </ul>
      )}
    </Card>
  );
}
