import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import McRail from "@/components/stats/mc/McRail";
import { PROJECTS_PATH, RAIL_PATH, serverGet } from "@/components/stats/mc/api";
import { DEFAULT_RAIL, findProject, projectHref } from "@/components/stats/mc/projects";
import { mcMetadata } from "@/components/stats/mc/seo";
import type { MinecraftProjects, RailConfig } from "@/components/stats/mc/types";

export const metadata: Metadata = mcMetadata({
  description: "Download statistics of every Miraculixx Minecraft project from Modrinth, plus live usage metrics: Minecraft versions, platforms and settings.",
  path: "/stats/mc",
});

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export default async function MinecraftStatsLayout({ children }: { children: ReactNode }) {
  const [projects, rail] = await Promise.all([serverGet<MinecraftProjects>(PROJECTS_PATH), serverGet<RailConfig>(RAIL_PATH, 60)]);
  const entries = (rail?.visible ?? DEFAULT_RAIL).map((slug) => {
    const project = findProject(projects, slug);
    return { href: projectHref(slug), name: project?.name ?? slug, icon: project?.icon ?? null };
  });
  return (
    <main className={`${inter.variable} flex min-h-screen flex-col bg-mr-bg font-inter text-[15px] text-mr-text md:flex-row`}>
      <McRail entries={entries} />
      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-5 px-4 py-6 md:px-8 md:py-8">{children}</div>
        <footer className="mx-auto w-full max-w-[1400px] px-4 pb-6 text-xs text-mr-secondary md:px-8">
          Download data from Modrinth analytics, refreshed hourly. Usage data is anonymous and covers installs seen in the last 30 days. Not affiliated with Modrinth or Minecraft.
        </footer>
      </div>
    </main>
  );
}
