import type { MinecraftProjects, PlatformProject } from "./types";

/** Shown in the rail while the rail config cannot be loaded, the list itself is managed on /stats/mc/admin */
export const DEFAULT_RAIL = ["veinminer"];

/** VeinMiner ships as the base mod plus client and enchantment addon, its page combines the downloads of all three */
export const VEINMINER_PARTS = ["veinminer", "veinminer-client", "veinminer-enchantment"];

/** Projects whose page combines others: the extra parts are not listed on their own in the admin rail editor */
export const COMBINED: Record<string, string[]> = { veinminer: VEINMINER_PARTS };

export const projectHref = (slug: string) => `/stats/mc/${slug}`;

// Modrinth slug -> CurseForge slug where the names differ, everything else is matched by slug or name
const CURSEFORGE_SLUGS: Record<string, string> = { veinminer: "veinminer-mod" };

export function findCurseforge(projects: MinecraftProjects | null, project: PlatformProject | undefined): PlatformProject | undefined {
  if (!project) return undefined;
  const slug = CURSEFORGE_SLUGS[project.slug] ?? project.slug;
  const list = projects?.curseforge?.projects ?? [];
  return list.find((p) => p.slug === slug) ?? list.find((p) => p.name.toLowerCase() === project.name.toLowerCase());
}

export function findProject(projects: MinecraftProjects | null, slug: string): PlatformProject | undefined {
  return projects?.modrinth?.projects.find((p) => p.slug === slug);
}
