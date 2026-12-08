import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDashboard from "@/components/stats/mc/ProjectDashboard";
import { DEFAULT_DAYS, PROJECTS_PATH, downloadsPath, serverGet, summaryPaths } from "@/components/stats/mc/api";
import { findCurseforge, findProject } from "@/components/stats/mc/projects";
import { mcMetadata } from "@/components/stats/mc/seo";
import type { DownloadsResponse, MinecraftProjects } from "@/components/stats/mc/types";

export const revalidate = 600;
export const generateStaticParams = async () => [];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = findProject(await serverGet<MinecraftProjects>(PROJECTS_PATH), slug);
  const name = project?.name ?? slug;
  return mcMetadata({ title: name, description: `${name} downloads over time, per Minecraft version and platform.`, path: `/stats/mc/${slug}` });
}

export default async function ProjectStatsPage({ params }: Props) {
  const { slug } = await params;
  const paths = summaryPaths(slug);
  const [projects, downloads, year, month] = await Promise.all([
    serverGet<MinecraftProjects>(PROJECTS_PATH),
    serverGet<DownloadsResponse>(downloadsPath({ days: DEFAULT_DAYS, project: slug, groupBy: "gameVersion" })),
    serverGet<DownloadsResponse>(paths.year),
    serverGet<DownloadsResponse>(paths.month),
  ]);
  const project = findProject(projects, slug);
  if (projects && !project && !downloads) notFound();
  return <ProjectDashboard slug={slug} project={project} curseforge={findCurseforge(projects, project)} initial={{ downloads, year, month }} />;
}
