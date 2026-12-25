import PokerGame from "@/components/game/poker/PokerGame";

export const metadata = { title: "Trivia Poker" };

export default async function PokerLobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <PokerGame code={code.toUpperCase()} />;
}
