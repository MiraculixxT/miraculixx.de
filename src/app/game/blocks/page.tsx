import LobbyStart from "@/components/game/LobbyStart";

export const metadata = { title: "Block Match" };

export default function BlocksStart() {
  return <LobbyStart game="blocks" name="BLOCK MATCH" kicker="WÄHLEN · AUFDECKEN · MATCHEN" title="Denkt ihr gleich?" host="Du wirst Host, wählst Jeder gegen Jeden oder Team-Duell und startest das Spiel." />;
}
