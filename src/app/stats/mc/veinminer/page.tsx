import type { Metadata } from "next";
import VeinminerDashboard from "@/components/stats/mc/VeinminerDashboard";
import { DEFAULT_DAYS, PROJECTS_PATH, VM_STATS_PATH, downloadsPath, historyPath, modrinthReleases, serverGet, summaryPaths } from "@/components/stats/mc/api";
import { VEINMINER_PARTS, findCurseforge, findProject } from "@/components/stats/mc/projects";
import { mcMetadata } from "@/components/stats/mc/seo";
import type { DownloadsResponse, HistoryResponse, MinecraftProjects, VMStats } from "@/components/stats/mc/types";

const SLUG = "veinminer";
const SCOPE = VEINMINER_PARTS.join(",");

export const revalidate = 600;

export const metadata: Metadata = mcMetadata({
  title: "VeinMiner",
  description: "VeinMiner downloads per Minecraft version, active servers and clients, platforms and how servers configure the mod.",
  path: "/stats/mc/veinminer",
});

export default async function VeinminerStatsPage() {
  const paths = summaryPaths(SCOPE);
  const [downloads, history, stats, projects, year, month, releases] = await Promise.all([
    serverGet<DownloadsResponse>(downloadsPath({ days: DEFAULT_DAYS, project: SCOPE, groupBy: "gameVersion" })),
    serverGet<HistoryResponse>(historyPath()),
    serverGet<VMStats>(VM_STATS_PATH),
    serverGet<MinecraftProjects>(PROJECTS_PATH),
    serverGet<DownloadsResponse>(paths.year),
    serverGet<DownloadsResponse>(paths.month),
    modrinthReleases(SLUG),
  ]);
  const parts = VEINMINER_PARTS.map((slug) => findProject(projects, slug)).filter((p) => p !== undefined);
  const allTime = parts.length ? parts.reduce((a, p) => a + p.downloads, 0) : null;
  const project = findProject(projects, SLUG);
  return <VeinminerDashboard scope={SCOPE} project={project} curseforge={findCurseforge(projects, project)} allTime={allTime} initial={{ downloads, history, stats, year, month, releases }} />;
}
