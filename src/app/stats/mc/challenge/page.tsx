import type { Metadata } from "next";
import MChallengeDashboard from "@/components/stats/mc/MChallengeDashboard";
import { DEFAULT_DAYS, MCH_STATS_PATH, PROJECTS_PATH, downloadsPath, mchHistoryPath, serverGet, summaryPaths } from "@/components/stats/mc/api";
import { findCurseforge, findProject } from "@/components/stats/mc/projects";
import { mcMetadata } from "@/components/stats/mc/seo";
import type { DownloadsResponse, MCHHistory, MCHStats, MinecraftProjects } from "@/components/stats/mc/types";

const SLUG = "challenge";

export const revalidate = 600;

export const metadata: Metadata = mcMetadata({
  title: "MChallenge",
  description: "MChallenge downloads per Minecraft version, active servers, platforms and which challenges are played the most.",
  path: "/stats/mc/challenge",
});

export default async function MChallengeStatsPage() {
  const paths = summaryPaths(SLUG);
  const [downloads, history, stats, projects, year, month] = await Promise.all([
    serverGet<DownloadsResponse>(downloadsPath({ days: DEFAULT_DAYS, project: SLUG, groupBy: "gameVersion" })),
    serverGet<MCHHistory>(mchHistoryPath()),
    serverGet<MCHStats>(MCH_STATS_PATH),
    serverGet<MinecraftProjects>(PROJECTS_PATH),
    serverGet<DownloadsResponse>(paths.year),
    serverGet<DownloadsResponse>(paths.month),
  ]);
  const project = findProject(projects, SLUG);
  return <MChallengeDashboard slug={SLUG} project={project} curseforge={findCurseforge(projects, project)} initial={{ downloads, history, stats, year, month }} />;
}
