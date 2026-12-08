import type { GameSortField, GamesQuery, Interval, OverviewQuery, SortDirection } from "./types";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function toSearchParams(raw: RawSearchParams) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) params.set(key, first);
  }
  return params;
}

export const RANGES = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
  { value: 365, label: "Last year" },
];
export const DEFAULT_RANGE = 90;

export function localDay(value: string | number | Date) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateRange(days: number) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  return { from: localDay(start), to: localDay(now) };
}

export type DashboardState = { range: number; interval: Interval; type: string; onlyTopseller: boolean; includePreorder: boolean; includeGiftcard: boolean };

export function dashboardState(params: URLSearchParams): DashboardState {
  return {
    range: RANGES.find((r) => String(r.value) === params.get("range"))?.value ?? DEFAULT_RANGE,
    interval: (params.get("interval") as Interval) ?? "day",
    type: params.get("type") ?? "all",
    onlyTopseller: params.get("topseller") === "1",
    includePreorder: params.get("preorder") === "1",
    includeGiftcard: params.get("giftcard") === "1",
  };
}

export function overviewQuery({ range, ...rest }: DashboardState): OverviewQuery {
  return { ...dateRange(range), ...rest };
}

export type GamesState = {
  snapshotTs: string;
  search: string;
  type: string;
  inStockOnly: boolean;
  topsellerOnly: boolean;
  preorderOnly: boolean;
  hideGiftcards: boolean;
  sortBy: GameSortField;
  sortDir: SortDirection;
  page: number;
  pageSize: number;
};

export function gamesState(params: URLSearchParams): GamesState {
  return {
    snapshotTs: params.get("date") ?? "",
    search: params.get("q") ?? "",
    type: params.get("type") ?? "all",
    inStockOnly: params.get("inStock") === "1",
    topsellerOnly: params.get("top") === "1",
    preorderOnly: params.get("pre") === "1",
    hideGiftcards: params.get("nogift") === "1",
    sortBy: (params.get("sortBy") as GameSortField) ?? "discount",
    sortDir: (params.get("sortDir") as SortDirection) ?? "desc",
    page: Number(params.get("page")) || 1,
    pageSize: Number(params.get("pageSize")) || 50,
  };
}

export function gamesQuery(s: GamesState): GamesQuery {
  return {
    snapshotTs: s.snapshotTs,
    type: s.type,
    search: s.search,
    inStock: s.inStockOnly ? true : undefined,
    topseller: s.topsellerOnly ? true : undefined,
    preorder: s.preorderOnly ? true : undefined,
    giftcard: s.hideGiftcards ? false : undefined,
    sortBy: s.sortBy,
    sortDir: s.sortDir,
    page: s.page,
    pageSize: s.pageSize,
  };
}
