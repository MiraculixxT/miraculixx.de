"use client";

import { summaryPaths } from "./api";
import DownloadsChart, { versionName } from "./DownloadsChart";
import PageBackdrop from "./PageBackdrop";
import ProjectHeader from "./ProjectHeader";
import Summary, { downloadFacts } from "./Summary";
import type { DownloadsResponse, PlatformProject } from "./types";
import { BarList, BoxIcon, Card, DownloadIcon, ErrorNote, GroupDivider, Kpi, formatDay, formatNumber, platformName } from "./ui";
import { useDownloads } from "./useDownloads";
import { useRemote } from "./useRemote";

/** Page for every project without a dashboard of its own: Modrinth downloads only */
export default function ProjectDashboard({ slug, project, curseforge, initial }: {
  slug: string;
  project: PlatformProject | undefined;
  curseforge: PlatformProject | undefined;
  initial: { downloads: DownloadsResponse | null; year: DownloadsResponse | null; month: DownloadsResponse | null };
}) {
  const downloads = useDownloads({ project: slug, groupBy: "gameVersion" }, initial.downloads);
  const paths = summaryPaths(slug);
  const { data: year } = useRemote<DownloadsResponse>(paths.year, paths.year, initial.year);
  const { data: month } = useRemote<DownloadsResponse>(paths.month, paths.month, initial.month);
  const data = downloads.data;
  const days = downloads.controls.days;

  return (
    <>
      <PageBackdrop icon={project?.icon} />
      <ProjectHeader project={project} curseforge={curseforge} fallbackName={slug} />

      {downloads.error && !data ? <ErrorNote>Modrinth analytics are currently unavailable.</ErrorNote> : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<DownloadIcon />} label="All-time downloads" value={project ? formatNumber(project.downloads) : "–"} sub="on Modrinth" />
        <Kpi icon={<DownloadIcon />} label={`Downloads, last ${days} days`} value={data ? formatNumber(data.total) : "–"} sub={data ? `≈ ${formatNumber(data.total / days)} per day` : undefined} />
        <Kpi icon={<BoxIcon />} label="Minecraft versions" value={data ? String(data.gameVersions.filter((v) => v.key !== "unknown").length) : "–"} sub={`downloaded in the last ${days} days`} />
        <Kpi icon={<BoxIcon />} label="Last update" value={project?.updated ? formatDay(project.updated) : "–"} sub={project ? `${project.type} on Modrinth` : undefined} />
      </div>

      <DownloadsChart data={data} loading={downloads.loading} controls={downloads.controls} subtitle="Per Minecraft version (newest one the downloaded file supports), top 8 shown" versionLabel={versionName} />

      <GroupDivider />
      <Summary facts={downloadFacts(year, month)} subtitle="From the Modrinth downloads" />
      <GroupDivider />

      <div className="grid gap-5 md:grid-cols-2">
        <Card variant="hover" title="Downloads by Minecraft Version" subtitle={`Last ${days} days`}>
          <BarList entries={(data?.gameVersions ?? []).map((v) => [v.key, v.downloads])} limit={10} labelFor={versionName} />
        </Card>
        <Card variant="hover" title="Downloads by Platform" subtitle={`Last ${days} days`}>
          <BarList entries={(data?.platforms ?? []).map((p) => [p.key, p.downloads])} labelFor={platformName} />
        </Card>
      </div>
    </>
  );
}
