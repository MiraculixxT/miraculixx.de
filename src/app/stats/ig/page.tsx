import Dashboard from "@/components/stats/ig/Dashboard";
import { dashboardState, overviewQuery, toSearchParams, type RawSearchParams } from "@/components/stats/ig/query";
import { igServerGet, serverMeta } from "@/components/stats/ig/serverApi";
import type { OverviewResponse } from "@/components/stats/ig/types";

export default async function InstantGamingDashboardPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const params = toSearchParams(await searchParams);
  const query = overviewQuery(dashboardState(params));
  const [meta, overview] = await Promise.all([serverMeta(), igServerGet<OverviewResponse>("overview", { ...query })]);
  return <Dashboard query={params.toString()} initialMeta={meta} initialPoints={overview?.points ?? null} />;
}
