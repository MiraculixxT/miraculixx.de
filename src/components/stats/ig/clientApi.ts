import type {
  GameHistoryQuery,
  GameHistoryResponse,
  GamesQuery,
  GamesResponse,
  GiveawaysResponse,
  MetaResponse,
  OverviewQuery,
  OverviewResponse,
} from "./types";

const DEFAULT_STATS_API_BASE = "https://api.miraculixx.de/stats/ig";
export const STATS_API_BASE = process.env.NEXT_PUBLIC_IG_STATS_API_BASE ?? DEFAULT_STATS_API_BASE;

export function withSearchParams(path: string, params: Record<string, string | number | boolean | undefined>, base = STATS_API_BASE) {
  const url = new URL(path, base.endsWith("/") ? base : `${base}/`);

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") {
      continue;
    }
    url.searchParams.set(key, String(value));
  }

  return `${url.toString()}`;
}

export async function fetchMeta(signal?: AbortSignal): Promise<MetaResponse> {
  const response = await fetch(withSearchParams("meta", {}), { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch meta (${response.status})`);
  }
  return response.json();
}

export async function fetchOverview(query: OverviewQuery, signal?: AbortSignal): Promise<OverviewResponse> {
  const path = withSearchParams("overview", {
    from: query.from,
    to: query.to,
    interval: query.interval,
    type: query.type,
    onlyTopseller: query.onlyTopseller,
    includePreorder: query.includePreorder,
    includeGiftcard: query.includeGiftcard,
  });

  const response = await fetch(path, { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch overview (${response.status})`);
  }
  return response.json();
}

export async function fetchGames(query: GamesQuery, signal?: AbortSignal): Promise<GamesResponse> {
  const path = withSearchParams("games", {
    snapshotTs: query.snapshotTs,
    type: query.type,
    search: query.search,
    preorder: query.preorder,
    giftcard: query.giftcard,
    topseller: query.topseller,
    inStock: query.inStock,
    sortBy: query.sortBy,
    sortDir: query.sortDir,
    page: query.page,
    pageSize: query.pageSize,
  });

  const response = await fetch(path, { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch games (${response.status})`);
  }
  return response.json();
}

export async function fetchGameHistory(query: GameHistoryQuery, signal?: AbortSignal): Promise<GameHistoryResponse> {
  const path = withSearchParams("games/history", {
    id: query.id,
    from: query.from,
    to: query.to,
  });

  const response = await fetch(path, { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch game history (${response.status})`);
  }
  return response.json();
}

export async function fetchGiveaways(signal?: AbortSignal): Promise<GiveawaysResponse> {
  const response = await fetch("/api/ig-giveaways", { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to fetch giveaways (${response.status})`);
  }
  return response.json();
}
