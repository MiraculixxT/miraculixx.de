import type { MetadataRoute } from "next";
import { SITE_URL } from "@/app/config";
import { PROJECTS_PATH, serverGet } from "@/components/stats/mc/api";
import type { MinecraftProjects } from "@/components/stats/mc/types";
import { serverGames, serverMeta } from "@/components/stats/ig/serverApi";
import type { GameRow } from "@/components/stats/ig/types";
import { gameHref, utcDay } from "@/components/stats/ig/ui";

// Rendered per request so a failed build-time fetch never sticks, the API responses themselves are cached
export const dynamic = "force-dynamic";
const CACHE = 21600;

const PAGE_SIZE = 200;
const CONCURRENCY = 6;

async function allGames(): Promise<GameRow[]> {
  const meta = await serverMeta(CACHE);
  if (!meta) return [];
  const query = { snapshotTs: utcDay(meta.latestSnapshotTs), sortBy: "name" as const, sortDir: "asc" as const, pageSize: PAGE_SIZE };
  const first = await serverGames({ ...query, page: 1 }, CACHE);
  if (!first) return [];
  const pages = Array.from({ length: Math.ceil(first.total / PAGE_SIZE) - 1 }, (_, i) => i + 2);
  const rows = [...first.rows];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    for (let page = pages.shift(); page; page = pages.shift()) rows.push(...((await serverGames({ ...query, page }, CACHE))?.rows ?? []));
  }));
  return rows;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [games, projects] = await Promise.all([allGames(), serverGet<MinecraftProjects>(PROJECTS_PATH, CACHE)]);
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "daily") => ({ url: `${SITE_URL}${path}`, priority, changeFrequency });
  const mcPaths = new Set(["/stats/mc", "/stats/mc/veinminer", "/stats/mc/challenge", ...(projects?.modrinth?.projects ?? []).map((p) => `/stats/mc/${p.slug}`)]);
  return [
    page("/", 1, "weekly"),
    page("/stats", 0.6, "monthly"),
    page("/iot", 0.5, "monthly"),
    page("/stats/ig", 0.9),
    page("/stats/ig/games", 0.9),
    page("/stats/ig/giveaways", 0.8),
    ...[...mcPaths].map((path) => page(path, path === "/stats/mc" ? 0.8 : 0.6)),
    ...games.map((g) => ({ url: `${SITE_URL}${gameHref(g.id, g.url)}`, lastModified: g.snapshotTs, changeFrequency: "daily" as const, priority: g.inStock ? 0.5 : 0.3 })),
  ];
}
