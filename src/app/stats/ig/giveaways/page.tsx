import GiveawaysView from "@/components/stats/ig/GiveawaysView";
import { peekGiveaways } from "@/components/stats/ig/giveawaysSource";

export const dynamic = "force-dynamic";

export default function InstantGamingGiveawaysPage() {
  return <GiveawaysView initial={peekGiveaways()} />;
}
