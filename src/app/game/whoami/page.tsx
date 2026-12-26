import LobbyStart from "@/components/game/LobbyStart";

export const metadata = { title: "Wer bin ich?" };

export default function WhoamiStart() {
  return <LobbyStart game="whoami" name="WER BIN ICH?" kicker="SCHREIBEN · FRAGEN · ÜBERLEBEN" title="Komm ans Feuer" host="Du wirst Host, holst bis zu 7 Mitspieler ans Lagerfeuer und leitest die Runde." />;
}
