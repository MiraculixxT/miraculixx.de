import ThisOrThatGame from "@/components/game/thisorthat/ThisOrThatGame";

export const metadata = { title: "This or That" };

export default async function ThisOrThatLobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ThisOrThatGame code={code.toUpperCase()} />;
}
