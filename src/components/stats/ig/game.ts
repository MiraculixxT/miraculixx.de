import { cache } from "react";
import { igServerRequest, serverGames, serverMeta } from "./serverApi";
import type { GameHistoryResponse, GameRow } from "./types";
import { utcDay } from "./ui";

export type GamePageData = { game: GameRow; history: GameHistoryResponse; canonical: string };

const HOUR = 3600;

export function decodeParam(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** null: unknown game. Throws when the API is down, so a valid page answers 500 (crawlers retry) instead of 404 */
export const loadGame = cache(async (param: string): Promise<GamePageData | null> => {
  const id = Number(param.match(/^(\d+)(?:-|$)/)?.[1]);
  if (!id) return null;
  const { status, data: history } = await igServerRequest<GameHistoryResponse>("games/history", { id }, HOUR);
  if (status === 0 || status >= 500) throw new Error(`Game history unavailable (${status})`);
  if (!history) return null;

  const meta = await serverMeta(HOUR);
  const search = meta ? await serverGames({ snapshotTs: utcDay(meta.latestSnapshotTs), search: history.name, pageSize: 100 }, HOUR) : null;
  const row = search?.rows.find((r) => r.id === id);
  const last = history.points[history.points.length - 1];
  if (!row && !last) return null;

  const lastSpan = history.availability[history.availability.length - 1];
  const game: GameRow = row ?? {
    snapshotTs: last.snapshotTs,
    id,
    name: history.name,
    type: history.type,
    url: history.url,
    categories: [],
    description: null,
    topseller: false,
    preorder: false,
    giftcard: false,
    inStock: lastSpan ? lastSpan.inStock > 0 : false,
    retail: last.retail,
    price: last.price,
    discount: last.discount,
    absDiscount: last.absDiscount,
  };
  return { game, history, canonical: `${id}-${history.url}` };
});

export function priceStats({ points, availability }: GameHistoryResponse) {
  if (points.length === 0) return null;
  const low = points.reduce((a, b) => (b.price < a.price ? b : a));
  const high = points.reduce((a, b) => (b.price > a.price ? b : a));
  const tracked = availability.reduce((sum, s) => sum + s.tracked, 0);
  const inStock = availability.reduce((sum, s) => sum + s.inStock, 0);
  return { low, high, since: availability[0]?.from ?? points[0].snapshotTs, stockPct: tracked > 0 ? Math.round((inStock / tracked) * 100) : null };
}
