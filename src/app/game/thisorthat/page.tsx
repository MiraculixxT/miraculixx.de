import LobbyStart from "@/components/game/LobbyStart";

export const metadata = { title: "This or That" };

export default function ThisOrThatStart() {
  return <LobbyStart game="thisorthat" name="THIS OR THAT" kicker="MORAL · GESCHMACK · KÜNSTLICHE INTELLIGENZ" title="Was würde die KI sagen?" host="Du wirst Host, wählst die Kategorie und deckst auf, wie Claude, Gemini, GPT, Grok und Qwen geantwortet haben." />;
}
