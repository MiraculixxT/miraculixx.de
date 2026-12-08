import { STATS_API_BASE, withSearchParams } from "./clientApi";
import type { GamesQuery, GamesResponse, MetaResponse } from "./types";

// Server side only: inside the docker network the public URL is not reachable
const SERVER_BASE = process.env.API_INTERNAL_URL ? `${process.env.API_INTERNAL_URL}/stats/ig` : STATS_API_BASE;

type Params = Record<string, string | number | boolean | undefined>;

/** status 0 means the API could not be reached */
export async function igServerRequest<T>(path: string, params: Params = {}, revalidate = 600): Promise<{ status: number; data: T | null }> {
  try {
    const res = await fetch(withSearchParams(path, params, SERVER_BASE), { next: { revalidate }, signal: AbortSignal.timeout(8000) });
    return { status: res.status, data: res.ok ? await res.json() : null };
  } catch {
    return { status: 0, data: null };
  }
}

export const igServerGet = async <T,>(path: string, params: Params = {}, revalidate = 600) => (await igServerRequest<T>(path, params, revalidate)).data;

export const serverMeta = (revalidate = 600) => igServerGet<MetaResponse>("meta", {}, revalidate);

export const serverGames = (query: GamesQuery, revalidate = 600) => igServerGet<GamesResponse>("games", { ...query }, revalidate);
