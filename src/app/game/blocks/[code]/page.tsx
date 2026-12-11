import BlocksGame from "@/components/game/blocks/BlocksGame";

export const metadata = { title: "Block Match" };

export default async function BlocksLobbyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <BlocksGame code={code.toUpperCase()} />;
}
