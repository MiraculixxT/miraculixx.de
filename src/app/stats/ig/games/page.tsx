import GamesView from "@/components/stats/ig/GamesView";
import { gamesQuery, gamesState, toSearchParams, type RawSearchParams } from "@/components/stats/ig/query";
import { serverGames, serverMeta } from "@/components/stats/ig/serverApi";
import { utcDay } from "@/components/stats/ig/ui";

export default async function InstantGamingGamesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const params = toSearchParams(await searchParams);
  const meta = await serverMeta();
  const state = gamesState(params);
  const snapshotTs = state.snapshotTs || (meta ? utcDay(meta.latestSnapshotTs) : "");
  const data = snapshotTs ? await serverGames(gamesQuery({ ...state, snapshotTs })) : null;
  return <GamesView query={params.toString()} initialMeta={meta} initialData={data} />;
}
