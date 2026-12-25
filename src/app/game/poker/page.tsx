import LobbyStart from "@/components/game/LobbyStart";

export const metadata = { title: "Trivia Poker" };

export default function PokerStart() {
  return <LobbyStart game="poker" name="TRIVIA POKER" kicker="SCHÄTZEN · SETZEN · BLUFFEN" title="Wer blufft am besten?" host="Du wirst Host, lädst bis zu 7 Mitspieler an den Tisch ein und startest das Spiel." />;
}
