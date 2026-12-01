import GlobalDashboard from "@/components/stats/mc/GlobalDashboard";
import { DEFAULT_DAYS, PROJECTS_PATH, VM_STATS_PATH, downloadsPath, historyPath, serverGet, summaryPaths } from "@/components/stats/mc/api";
import type { DownloadsResponse, HistoryResponse, MinecraftProjects, VMStats } from "@/components/stats/mc/types";

export const revalidate = 600;

export default async function MinecraftStatsPage() {
  const paths = summaryPaths();
  const [downloads, history, stats, projects, year, month] = await Promise.all([
    serverGet<DownloadsResponse>(downloadsPath({ days: DEFAULT_DAYS, groupBy: "project" })),
    serverGet<HistoryResponse>(historyPath()),
    serverGet<VMStats>(VM_STATS_PATH),
    serverGet<MinecraftProjects>(PROJECTS_PATH),
    serverGet<DownloadsResponse>(paths.year),
    serverGet<DownloadsResponse>(paths.month),
  ]);
  return <GlobalDashboard initial={{ downloads, history, stats, projects, year, month }} />;
}
