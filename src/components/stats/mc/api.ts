import type { DownloadsQuery } from "./types";

// Like the IG module: dev talks to the live API too, there is no usable local backend for this data
const API_URL = process.env.NEXT_PUBLIC_MC_STATS_API_BASE ?? "https://api.miraculixx.de";
// Server side only: inside the docker network the public URL is not reachable
const SERVER_API_URL = process.env.API_INTERNAL_URL ?? API_URL;

export const DEFAULT_DAYS = 90;
export const HISTORY_DAYS = 365;

export function downloadsPath(query: DownloadsQuery) {
  const params = new URLSearchParams({ days: String(query.days), groupBy: query.groupBy });
  if (query.gameVersion) params.set("gameVersion", query.gameVersion);
  if (query.project) params.set("project", query.project);
  return `/stats/mc/downloads?${params}`;
}

export const historyPath = (days = HISTORY_DAYS) => `/metrics/vm/history?days=${days}`;
export const VM_STATS_PATH = "/metrics/vm/stats";
export const mchHistoryPath = (days = HISTORY_DAYS) => `/metrics/mch/history?days=${days}`;
export const MCH_STATS_PATH = "/metrics/mch/stats";
export const PROJECTS_PATH = "/projects/minecraft";

export const RAIL_PATH = "/stats/mc/rail";
export const SUMMARY_DAYS = 365;
export const summaryPaths = (project?: string) => ({
  year: downloadsPath({ days: SUMMARY_DAYS, project, groupBy: "gameVersion" }),
  month: downloadsPath({ days: 30, project, groupBy: "gameVersion" }),
});

/** Server side, ISR cached: pages render with data instead of a loading state */
export async function serverGet<T>(path: string, revalidate = 600): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API_URL}${path}`, { next: { revalidate }, signal: AbortSignal.timeout(5000) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// Survives client navigation between the project pages, so switching back and forth never refetches
const MEMO_TTL = 10 * 60 * 1000;
const memo = new Map<string, { at: number; value: Promise<unknown> }>();

export function seed(path: string, value: unknown) {
  if (value !== null && value !== undefined && !memo.has(path)) memo.set(path, { at: Date.now(), value: Promise.resolve(value) });
}

export function clientGet<T>(path: string): Promise<T> {
  const hit = memo.get(path);
  if (hit && Date.now() - hit.at < MEMO_TTL) return hit.value as Promise<T>;
  const request = fetch(`${API_URL}${path}`).then((res) => {
    if (!res.ok) throw new Error(`${path} failed (${res.status})`);
    return res.json() as Promise<T>;
  });
  memo.set(path, { at: Date.now(), value: request });
  request.catch(() => memo.delete(path));
  if (memo.size > 200) memo.delete(memo.keys().next().value!);
  return request;
}

/** Version numbers newest first, plus the newest release per "loader|minecraft version" */
export interface Releases {
  order: string[];
  latest: Record<string, string>;
}

/** Server side, straight from Modrinth: the backend does not track release lists */
export async function modrinthReleases(slug: string): Promise<Releases | null> {
  try {
    const res = await fetch(`https://api.modrinth.com/v2/project/${slug}/version`, {
      headers: { "User-Agent": "MiraculixxT/miraculixx.de (miraculixx.de/stats/mc)" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const versions: { version_number: string; version_type: string; loaders: string[]; game_versions: string[]; date_published: string }[] = await res.json();
    versions.sort((a, b) => Date.parse(b.date_published) - Date.parse(a.date_published));
    const latest: Record<string, string> = {};
    for (const v of versions) {
      if (v.version_type !== "release") continue;
      for (const loader of v.loaders) for (const game of v.game_versions) latest[`${loader}|${game}`] ??= v.version_number;
    }
    return { order: versions.map((v) => v.version_number), latest };
  } catch {
    return null;
  }
}
